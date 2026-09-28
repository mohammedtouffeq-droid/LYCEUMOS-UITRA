import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
 return {name:'Lyceum',short_name:'Lyceum',start_url:'/',display:'standalone',background_color:'#0b1020',theme_color:'#0b1020',share_target:{action:'/share-target',method:'POST',enctype:'multipart/form-data',params:{title:'title',text:'text',url:'url',files:[{name:'files',accept:['image/*','application/pdf','text/plain']}]}},shortcuts:[{name:'AI Teacher',short_name:'Teacher',url:'/tutor'},{name:'Live Runtime',short_name:'Runtime',url:'/tier-runtime'},{name:'Study Tools',short_name:'Study',url:'/study-tools'}]}
}
