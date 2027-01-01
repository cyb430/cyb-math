const pagesHost = 'cyb-math.pages.dev';
const targetOrigin = 'https://cyb-math.cn';

export default {
  async fetch(request, env) {
    const source = new URL(request.url);
    if (source.hostname === pagesHost || source.hostname.endsWith(`.${pagesHost}`)) {
      return Response.redirect(`${targetOrigin}${source.pathname}${source.search}`, 301);
    }

    if (/^\/volunteer(?:\/|$)/.test(source.pathname)) {
      if (source.pathname.startsWith('/volunteer/api/')) {
        return Response.json({applications_open: false, received: false, error: 'closed'}, {
          status: source.pathname === '/volunteer/api/availability' ? 200 : 410,
          headers: {'Cache-Control': 'no-store'}
        });
      }
      return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>项目已结束 | CYB Math</title><main><h1>志愿计算项目已结束</h1><p>感谢大家的参与。项目已停止接受申请。</p><a href="/">返回 CYB Math</a></main></html>', {
        status: 410, headers: {'Content-Type': 'text/html; charset=utf-8'}
      });
    }
    return env.ASSETS.fetch(request);
  },
};
