export const metadata = { title: "Editorial Standards" };

export default function EditorialStandardsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="editorial-title text-5xl font-black">Editorial standards</h1>
      <div className="article-body mt-8">
        <p>KelechiUgoh.com distinguishes original reporting, original opinion, curated coverage, and AI-assisted synthesis. Every AI-assisted article must be reviewed, fact-checked, and explicitly approved by an authorized editor before publication.</p>
        <h2>Source and correction policy</h2>
        <p>Claims are linked to primary or reputable sources whenever possible. Material corrections are timestamped and appended to the article. Readers may request a correction at office@kelechiugoh.com.</p>
        <h2>Independence</h2>
        <p>Sponsored material is clearly labelled as advertising. Advertisers cannot determine editorial conclusions. Direct conflicts of interest must be disclosed.</p>
      </div>
    </main>
  );
}
