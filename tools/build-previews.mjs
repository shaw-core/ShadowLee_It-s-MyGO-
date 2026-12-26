// 分支预览版：把还没合并进 main 的分支各构建一份，放到 /preview/<分支名>/，并生成 /preview/ 目录页。
// 由 .github/workflows/main.yml 的 previews 任务调用；单个分支失败只跳过它自己，不影响其他分支和正式版。
//
//   node tools/build-previews.mjs <输出目录>
//
// 规则：
//   · 分支名里的 / 等符号换成 -，例如 astra/overhaul → /preview/astra-overhaul/
//   · 已经合并进 main 的分支、只改了文档 / 部署配置的分支、EXCLUDE 里的分支不构建
//   · 最多构建最近更新的 MAX 个（GitHub Pages 整站上限 1 GB，每份约 70 MB）
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SITE = '/ShadowLee_It-s-MyGO-/';
const EXCLUDE = [
  'main', 'HEAD',
  'toy-build',      // 给 B 站 Toy 打包的旧版，有自己的发布方式
  'astra/settings', // 世界与角色设定集，不需要预览
];
const NOT_GAME = /^(docs|tools|\.github)\/|\.(md|pdf)$/i; // 只改了这些文件的分支，游戏和 main 一样
const MAX = 8;

const out = resolve(process.argv[2] ?? 'previews');
const work = mkdtempSync(join(tmpdir(), 'previews-')); // 放在仓库外面，免得 Tailwind 按本仓库的 .gitignore 漏扫样式
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const run = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, stdio: 'inherit', timeout: 5 * 60_000 });
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// GitHub Actions 的提示：% 和换行要转义，避免分支名、报错内容破坏格式
const warn = s => console.log(`::warning::${s.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);

// 预览版和正式版在同一个域名下，浏览器会让它们共用 localStorage。
// 给每个预览版的键加上自己的前缀，在预览版里解锁 / 通关就不会改掉正式版（或别的分支）的存档。
const isolateSaves = (file, slug) => {
  const html = readFileSync(file, 'utf8');
  // 必须排在游戏脚本之前；注入不了就当构建失败，宁可没有预览版也不能碰到正式存档
  if (!html.includes('<head>')) throw new Error('index.html 里没有 <head>，无法隔离存档');
  const shim = `<script>
(function () {
  var P = ${JSON.stringify(`preview:${slug}:`)}, S = Storage.prototype;
  ['getItem', 'setItem', 'removeItem'].forEach(function (name) {
    var raw = S[name];
    S[name] = function (key) {
      var args = Array.prototype.slice.call(arguments);
      if (this === window.localStorage) args[0] = P + key;
      return raw.apply(this, args);
    };
  });
})();
</script>`;
  writeFileSync(file, html.replace('<head>', () => `<head>\n${shim}`));
};

// 相对 main 改了游戏内容才算一个版本；已合并的分支没有差异，也会在这里被跳过
const changesGame = branch => {
  try {
    return git('diff', '--name-only', '-z', `origin/main...origin/${branch}`).split('\0').some(f => f && !NOT_GAME.test(f));
  } catch { return true; } // 和 main 没有共同历史，没法比较，照常构建
};

const found = git('for-each-ref', '--sort=-committerdate', '--format=%(refname:lstrip=3)', 'refs/remotes/origin')
  .split('\n')
  .filter(b => b && !EXCLUDE.includes(b) && changesGame(b));
if (found.length > MAX) warn(`未合并的分支有 ${found.length} 个，只构建最近更新的 ${MAX} 个，跳过：${found.slice(MAX).join('、')}`);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const list = [];
for (const branch of found.slice(0, MAX)) {
  const slug = branch.replace(/[^\p{L}\p{N}._-]+/gu, '-');
  const url = `${SITE}preview/${encodeURIComponent(slug)}/`;
  const src = join(work, slug);
  const [date, subject] = git('log', '-1', '--date=format:%Y-%m-%d %H:%M', '--format=%ad%n%s', `origin/${branch}`).split('\n');
  const item = { branch, url, date, subject: subject ?? '', version: '', ok: false };
  list.push(item);
  console.log(`\n===== ${branch} → ${url}`);
  try {
    if (existsSync(join(out, slug))) throw new Error('和另一个分支的预览地址重名，请改一下分支名');
    git('worktree', 'add', '--force', '--detach', src, `origin/${branch}`);
    item.version = /GAME_VERSION\s*=\s*'([^']+)'/.exec(readFileSync(join(src, 'version.ts'), 'utf8'))?.[1] ?? '';
    run(src, 'npm', ['install', '--no-audit', '--no-fund']);
    run(src, 'npm', ['run', 'build', '--', `--base=${url}`]);
    isolateSaves(join(src, 'dist/index.html'), slug);
    cpSync(join(src, 'dist'), join(out, slug), { recursive: true });
    item.ok = true;
  } catch (e) {
    warn(`分支 ${branch} 的预览版没有构建成功：${e.message}`);
  } finally {
    rmSync(src, { recursive: true, force: true });
  }
}
rmSync(work, { recursive: true, force: true });
git('worktree', 'prune');

const card = i => `<li>${i.ok ? `<a href="${i.url}">${esc(i.branch)}</a>` : `<b>${esc(i.branch)}</b>`} <span>${esc(i.version)}${i.ok ? '' : ' · 构建失败'}</span><p>${esc(i.date)} · ${esc(i.subject)}</p></li>`;
writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex" />
<title>分支预览版 · 李豆沙的次元冲刺</title>
<style>
body { max-width: 640px; margin: 48px auto; padding: 0 20px; font: 16px/1.6 system-ui, "PingFang SC", "Microsoft YaHei", sans-serif; color: #1e293b; background: #fbf7ef; }
h1 { font-size: 24px; }
ul { list-style: none; padding: 0; }
li { margin: 14px 0; padding: 14px 18px; background: #fff; border: 2px solid #1e3a8a; }
li a, li b { font-size: 18px; font-weight: 700; overflow-wrap: anywhere; }
a { color: #1e3a8a; }
span, p { color: #64748b; font-size: 14px; }
p { margin: 4px 0 0; }
</style>
</head>
<body>
<h1>分支预览版</h1>
<p>还在开发中的版本。每个版本的存档各自独立，不会影响<a href="${SITE}">正式版</a>。</p>
<ul>${list.map(card).join('\n') || '<li>现在没有开发中的版本。</li>'}</ul>
</body>
</html>
`);
console.log(`\n完成：${list.filter(i => i.ok).length} / ${list.length} 个分支`);
