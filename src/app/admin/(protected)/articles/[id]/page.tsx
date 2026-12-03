import { ArticleEditor } from "@/components/admin/article-editor";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Editorial studio</p><h1 className="editorial-title mb-8 mt-2 text-4xl font-black">Review & edit article</h1><ArticleEditor articleId={id} /></div>;
}
