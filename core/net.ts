// 下载：静态站偶尔会对个别文件返回 5xx，或者连接断一下。整个间章不能因为一张图没下来就卡住，所以都从这里走，失败了隔一会儿自动再试。
const nap = (i: number) => new Promise(r => setTimeout(r, 350 * 2 ** i + Math.random() * 250));

/** 带重试的 fetch。只返回成功的响应；404 说明文件真的不存在，不再试 */
export async function grab(url: string, tries = 5): Promise<Response> {
  for (let i = 0; ; i++) {
    let gone = false;
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);   // 二十秒还没有回音就当断了
      const r = await fetch(url, { signal: c.signal, ...(i ? { cache: 'reload' as const } : {}) }).finally(() => clearTimeout(t));
      if (r.ok) return r;
      gone = r.status === 404; throw new Error(`${r.status} ${url.split('/').pop()}`);
    } catch (e) { if (gone || i >= tries - 1) throw e; }
    await nap(i);
  }
}
/** 别的加载器（贴图、模型）用的重试 */
export async function again<T>(f: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i >= tries - 1) throw e instanceof Error ? e : new Error('有文件没有下载下来'); } await nap(i); }
}
