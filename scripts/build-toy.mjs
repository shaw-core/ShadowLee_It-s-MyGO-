// 生成 B 站 Toy 上传包：dist-toy/（静态目录）+ dist-toy.zip
//   npm run build:toy
import { execSync } from 'node:child_process';
import { cpSync, rmSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, 'dist-toy');
const zip = join(root, 'dist-toy.zip');

execSync('npx vite build', { cwd: root, stdio: 'inherit', env: { ...process.env, BUILD_TARGET: 'toy' } });
cpSync(join(root, 'toy/fonts.css'), join(out, 'fonts.css'));
cpSync(join(root, 'toy/fonts'), join(out, 'fonts'), { recursive: true });

// 确认 10 首翻奏没有混进来
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const files = walk(out);
const leaked = files.filter(f => /_8bit/.test(f));
if (leaked.length) throw new Error('Toy 包里不该有这些文件：\n' + leaked.join('\n'));

if (existsSync(zip)) rmSync(zip);
execSync(`zip -qr -X "${zip}" .`, { cwd: out });
const mb = n => (n / 1048576).toFixed(2) + ' MB';
console.log(`\nToy 包：${zip}（${mb(statSync(zip).size)}，${files.length} 个文件）`);
