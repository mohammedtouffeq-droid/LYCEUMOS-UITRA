import {NextRequest,NextResponse} from 'next/server'
export async function POST(req:NextRequest){
 const form=await req.formData(); const title=String(form.get('title')||'Shared doubt'); const text=String(form.get('text')||''); const url=String(form.get('url')||'');
 const target=new URL('/share',req.url); target.searchParams.set('title',title); target.searchParams.set('text',[text,url].filter(Boolean).join('\n'));
 return NextResponse.redirect(target,303)
}
