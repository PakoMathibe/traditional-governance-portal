export const categories=["constitution","customary_instrument","policy","procedure","minutes","resolution","report","circular","other"];
export const statuses=["draft","submitted","approved","published","rejected","archived"];
export type RegisterFilters={q:string;category:string;status:string;body:string;page:number};
export function parseRegisterFilters(params:Record<string,string|string[]|undefined>):RegisterFilters {
 const val=(key:string)=>typeof params[key]==="string"?(params[key] as string).trim():"";
 // Restrict PostgREST filter syntax and wildcard characters; searches are literal.
 const q=val("q").replace(/[^\\p{L}\\p{N} .-]/gu,"").slice(0,100);
 const category=val("category"),status=val("state"),body=val("body"),page=Number(val("page"));
 return {q,category:categories.includes(category)?category:"",status:statuses.includes(status)?status:"",body:/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body)?body:"",page:Number.isSafeInteger(page)&&page>0&&page<=100000?page:1};
}
export function registerQuery(f:RegisterFilters) {
 const p=new URLSearchParams();if(f.q)p.set("q",f.q);if(f.category)p.set("category",f.category);if(f.status)p.set("state",f.status);if(f.body)p.set("body",f.body);if(f.page>1)p.set("page",String(f.page));return p.toString();
}
