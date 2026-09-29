/** Lyceum edge router.
 * Deploy behind Cloudflare Workers + Load Balancing. This worker is a routing
 * reference: origin pools/health checks are configured in the Cloudflare UI or
 * Terraform, not hard-coded secrets.
 */
export default {
  async fetch(request, env) {
    const country = (request.cf && request.cf.country) || 'IN';
    const region = ({IN:'ap-south-1',PK:'ap-south-1',BD:'ap-south-1',NP:'ap-south-1',JP:'ap-northeast-1',SG:'ap-southeast-1',AU:'ap-southeast-2',GB:'eu-west-2',DE:'eu-central-1',US:'us-east-1',CA:'ca-central-1',BR:'sa-east-1'})[country] || env.DEFAULT_REGION || 'ap-south-1';
    const origin = env[`ORIGIN_${region.replaceAll('-','_').toUpperCase()}`];
    if (!origin) return new Response('Lyceum edge origin is not configured for this region.', {status:503});
    const url = new URL(request.url); const upstream = new URL(origin); upstream.pathname=url.pathname; upstream.search=url.search;
    const headers=new Headers(request.headers); headers.set('X-Lyceum-Region',region); headers.set('X-Lyceum-Edge','cloudflare');
    return fetch(new Request(upstream.toString(),{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'follow'}));
  }
};
