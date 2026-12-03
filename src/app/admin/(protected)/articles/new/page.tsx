import { ArticleEditor } from "@/components/admin/article-editor";

export default function NewArticlePage() {
  return <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Original content studio</p><h1 className="editorial-title mb-8 mt-2 text-4xl font-black">Write an original post</h1><ArticleEditor /></div>;
}
