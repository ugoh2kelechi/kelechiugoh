"use client";

import { useEffect, useMemo, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRouter } from "next/navigation";
import { Bold, ExternalLink, Heading2, ImageUp, Italic, List, Quote, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Source = { title: string; url: string; publisher: string; excerpt?: string | null };
type ArticleData = {
  id?: string;
  title: string;
  dek?: string | null;
  excerpt?: string | null;
  bodyHtml: string;
  featuredImageUrl: string;
  featuredImageAlt?: string | null;
  featuredVideoUrl?: string | null;
  imageCredit?: string | null;
  categoryId: string;
  origin: "ORIGINAL" | "CURATED" | "AI_SYNTHESIZED";
  isExclusive: boolean;
  aiGenerated: boolean;
  aiDisclosure?: string | null;
  kkuTakeaway?: string | null;
  bylineLabel?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  tags: { tag: { name: string } }[];
  sources: Source[];
  socialAutoPost: boolean;
  socialCaption?: string | null;
  socialHashtags: string[];
  status?: string;
};

type Category = { id: string; name: string; slug: string };

const emptyArticle: ArticleData = {
  title: "",
  bodyHtml: "<p>Start writing your editorial briefing…</p>",
  featuredImageUrl: "",
  categoryId: "",
  origin: "ORIGINAL",
  isExclusive: true,
  aiGenerated: false,
  tags: [],
  sources: [],
  socialAutoPost: true,
  socialHashtags: [],
};

export function ArticleEditor({ articleId }: { articleId?: string }) {
  const router = useRouter();
  const [article, setArticle] = useState<ArticleData>(emptyArticle);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pending, setPending] = useState(false);
  const [loaded, setLoaded] = useState(!articleId);

  const editor = useEditor({
    extensions: [StarterKit],
    content: emptyArticle.bodyHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "article-body min-h-[420px] p-5 outline-none" },
    },
  });

  useEffect(() => {
    void fetch("/api/categories").then((response) => response.json()).then((data) => setCategories(data.categories));
    if (!articleId) return;
    void fetch(`/api/articles/${articleId}`).then(async (response) => {
      if (!response.ok) throw new Error("Article could not be loaded");
      const data = await response.json();
      setArticle(data.article);
      editor?.commands.setContent(data.article.bodyHtml);
      setLoaded(true);
    }).catch((error) => toast.error(error.message));
  }, [articleId, editor]);

  const payload = useMemo(
    () => ({
      title: article.title,
      dek: article.dek || undefined,
      excerpt: article.excerpt || undefined,
      bodyHtml: editor?.getHTML() ?? article.bodyHtml,
      bodyJson: editor?.getJSON(),
      featuredImageUrl: article.featuredImageUrl,
      featuredImageAlt: article.featuredImageAlt || undefined,
      featuredVideoUrl: article.featuredVideoUrl || undefined,
      imageCredit: article.imageCredit || undefined,
      categoryId: article.categoryId,
      origin: article.origin,
      isExclusive: article.isExclusive,
      aiGenerated: article.aiGenerated,
      aiDisclosure: article.aiDisclosure || undefined,
      kkuTakeaway: article.kkuTakeaway || undefined,
      bylineLabel: article.bylineLabel || undefined,
      metaTitle: article.metaTitle || undefined,
      metaDescription: article.metaDescription || undefined,
      canonicalUrl: article.canonicalUrl || undefined,
      ogImageUrl: article.ogImageUrl || undefined,
      tags: article.tags.map((item) => item.tag.name),
      sources: article.sources,
      socialAutoPost: article.socialAutoPost,
      socialCaption: article.socialCaption || undefined,
      socialHashtags: article.socialHashtags,
    }),
    [article, editor],
  );

  async function save() {
    setPending(true);
    const response = await fetch(articleId ? `/api/articles/${articleId}` : "/api/articles", {
      method: articleId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => null);
    setPending(false);
    if (!response.ok) {
      toast.error(data?.error ?? "The article could not be saved.");
      return null;
    }
    toast.success(articleId ? "Editorial changes saved." : "Article created.");
    setArticle(data.article);
    if (!articleId) router.replace(`/admin/articles/${data.article.id}`);
    return data.article;
  }

  async function publish() {
    const saved = articleId ? await save() : await save();
    const id = articleId ?? saved?.id;
    if (!id) return;
    setPending(true);
    const response = await fetch(`/api/articles/${id}/publish`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    setPending(false);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      toast.error(data?.error ?? "Approval and publication failed.");
      return;
    }
    toast.success("Article approved and published.");
    router.push("/admin/review");
    router.refresh();
  }

  async function upload(file: File) {
    const response = await fetch("/api/media/upload-url", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fileName: file.name, contentType: file.type }),
    });
    const signed = await response.json();
    if (!response.ok) {
      toast.error(signed?.error ?? "Upload URL could not be created.");
      return;
    }
    const upload = await fetch(signed.uploadUrl, {
      method: "PUT",
      headers: { "content-type": file.type },
      body: file,
    });
    if (!upload.ok) {
      toast.error("The media upload failed.");
      return;
    }
    setArticle((current) => ({ ...current, featuredImageUrl: signed.publicUrl }));
    toast.success("Featured media uploaded.");
  }

  if (!loaded || !editor) return <div className="py-24 text-center text-sm text-muted">Loading editorial studio…</div>;

  return (
    <div className="grid gap-7 2xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <input
          value={article.title}
          onChange={(event) => setArticle({ ...article, title: event.target.value })}
          placeholder="Headline"
          className="editorial-title w-full border-0 bg-transparent py-3 text-4xl font-black outline-none placeholder:text-muted/40 sm:text-5xl"
        />
        <textarea
          value={article.dek ?? ""}
          onChange={(event) => setArticle({ ...article, dek: event.target.value })}
          placeholder="Write a concise standfirst that explains why readers should care…"
          className="mt-2 min-h-20 w-full resize-none border-b bg-transparent py-3 text-lg text-muted outline-none"
        />
        <div className="mt-6 border bg-surface">
          <div className="flex flex-wrap gap-1 border-b p-2">
            <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleBold().run()} aria-label="Bold"><Bold className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic"><Italic className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Heading"><Heading2 className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="List"><List className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().toggleBlockquote().run()} aria-label="Quote"><Quote className="size-4" /></Button>
          </div>
          <EditorContent editor={editor} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" onClick={save} disabled={pending} variant="outline"><Save className="size-4" /> Save draft</Button>
          <Button type="button" onClick={publish} disabled={pending || !article.title || !article.categoryId || !article.featuredImageUrl} variant="brand"><Send className="size-4" /> Approve & publish</Button>
        </div>
      </div>

      <aside className="space-y-5">
        <Panel title="Publishing">
          <SelectField label="Category" value={article.categoryId} onChange={(categoryId) => setArticle({ ...article, categoryId })}>
            <option value="">Select category</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </SelectField>
          <SelectField label="Editorial origin" value={article.origin} onChange={(origin) => setArticle({ ...article, origin: origin as ArticleData["origin"] })}>
            <option value="ORIGINAL">Original KKU editorial</option>
            <option value="CURATED">Curated & reviewed brief</option>
            <option value="AI_SYNTHESIZED">AI synthesized</option>
          </SelectField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={article.isExclusive} onChange={(event) => setArticle({ ...article, isExclusive: event.target.checked })} /> Mark as original / exclusive</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={article.socialAutoPost} onChange={(event) => setArticle({ ...article, socialAutoPost: event.target.checked })} /> Publish to connected social channels</label>
        </Panel>
        <Panel title="Featured media">
          <TextField label="Image URL" value={article.featuredImageUrl} onChange={(featuredImageUrl) => setArticle({ ...article, featuredImageUrl })} />
          <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed bg-background p-4 text-xs font-bold text-muted hover:border-brand hover:text-brand">
            <ImageUp className="size-4" /> Upload to Google Cloud Storage
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4" hidden onChange={(event) => event.target.files?.[0] && upload(event.target.files[0])} />
          </label>
          <TextField label="Image alt text" value={article.featuredImageAlt ?? ""} onChange={(featuredImageAlt) => setArticle({ ...article, featuredImageAlt })} />
          <TextField label="Video URL (optional)" value={article.featuredVideoUrl ?? ""} onChange={(featuredVideoUrl) => setArticle({ ...article, featuredVideoUrl })} />
        </Panel>
        <Panel title="SEO & discovery">
          <TextField label="Meta title" value={article.metaTitle ?? article.title} onChange={(metaTitle) => setArticle({ ...article, metaTitle })} maxLength={70} />
          <TextAreaField label="Meta description" value={article.metaDescription ?? ""} onChange={(metaDescription) => setArticle({ ...article, metaDescription })} maxLength={170} />
          <TextField label="Tags, comma separated" value={article.tags.map((item) => item.tag.name).join(", ")} onChange={(value) => setArticle({ ...article, tags: value.split(",").map((name) => ({ tag: { name: name.trim() } })).filter((item) => item.tag.name) })} />
        </Panel>
        <Panel title="KKU takeaway">
          <TextAreaField label="Why this matters" value={article.kkuTakeaway ?? ""} onChange={(kkuTakeaway) => setArticle({ ...article, kkuTakeaway })} maxLength={2000} />
        </Panel>
        <Panel title="Sources">
          {article.aiGenerated && article.sources.length === 0 && (
            <p className="border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
              AI-assisted articles cannot be published without at least one original
              source link.
            </p>
          )}
          {article.sources.length ? article.sources.map((source, index) => <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noreferrer" className="flex items-start justify-between gap-2 border-b pb-3 text-sm"><span><strong>{source.publisher}</strong><span className="mt-1 block text-muted">{source.title}</span></span><ExternalLink className="size-3.5 shrink-0 text-brand" /></a>) : <p className="text-sm text-muted">No linked sources. Curated and AI-assisted stories display original links at the end of each article.</p>}
        </Panel>
      </aside>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border bg-surface p-5"><h2 className="editorial-title text-xl font-bold">{title}</h2><div className="mt-4 grid gap-4">{children}</div></section>;
}

function TextField({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (value: string) => void; maxLength?: number }) {
  return <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">{label}<input value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-brand" /></label>;
}

function TextAreaField({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (value: string) => void; maxLength?: number }) {
  return <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">{label}<textarea value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} className="min-h-24 resize-y border bg-background p-3 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-brand" /></label>;
}

function SelectField({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 border bg-background px-3 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-brand">{children}</select></label>;
}
