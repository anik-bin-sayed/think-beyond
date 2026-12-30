import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const categories = ["Thoughts","Dreams","Unfulfilled Dreams","Untold Stories","Love & Relationships","Life Lessons","Self Reflection","Letters","Regrets","Motivation","Society","Other"];
async function main(){
 const categoryRows=new Map<string,string>();
 for(const name of categories){const slug=name.toLowerCase().replaceAll(" ","-").replaceAll("&","and");const category=await prisma.category.upsert({where:{slug},update:{name},create:{name,slug}});categoryRows.set(name,category.id);}
 if(process.env.NODE_ENV==="production")return;
 const demo=[
  {username:"nadia.rahman",email:"nadia@example.test",name:"Nadia Rahman",category:"Life Lessons",title:"The quiet courage of beginning again",content:"I used to think starting over meant I had failed. It took a long time to understand that sometimes, beginning again is the bravest thing we do.",tags:["growth","new beginnings"]},
  {username:"arif.hasan",email:"arif@example.test",name:"Arif Hasan",category:"Dreams",title:"A little bookshop by the river",content:"One day I want a small bookshop where the tea is always warm, the windows look out to the water, and nobody feels rushed to leave.",tags:["small dreams","the future"]},
  {username:"quietly",email:"quietly@example.test",name:"Someone, quietly",category:"Untold Stories",title:"To the person I was at seventeen",content:"You don't have to have it all figured out. The life that is waiting for you is softer than you can imagine right now.",tags:["a letter to myself"],anonymous:true},
 ];
 for(const entry of demo){const user=await prisma.user.upsert({where:{email:entry.email},update:{name:entry.name},create:{email:entry.email,username:entry.username,name:entry.name,profile:{create:{}}}});const slug=entry.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const tagRows=await Promise.all(entry.tags.map((name)=>prisma.tag.upsert({where:{name},update:{},create:{name}})));await prisma.post.upsert({where:{slug},update:{},create:{slug,authorId:user.id,title:entry.title,content:entry.content,anonymous:entry.anonymous??false,status:"PUBLISHED",visibility:"PUBLIC",categoryId:categoryRows.get(entry.category),tags:{create:tagRows.map((tag)=>({tag:{connect:{id:tag.id}}}))}}});}
}
main().finally(()=>prisma.$disconnect());
