import { CommunityHub } from "@/components/community-hub";
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const heading=slug.replaceAll("-"," ").replaceAll("and","&");return <CommunityHub kind="explore" category={slug} heading={heading}/>}
