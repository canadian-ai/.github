/** Facts for search engines, as a script tag. `lib/structured-data.ts` decides what they are. */
export const StructuredData = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
