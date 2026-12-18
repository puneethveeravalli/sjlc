import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import SectionRenderer from "../cms/SectionRenderer";

export default function DynamicPage({ fixedSlug }) {
  const params = useParams();
  const slug = fixedSlug || params.slug;
  const [page, setPage] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    setPage(null);
    setLoading(true);
    setError("");
    axios
      .get("/api/pages/public/" + encodeURIComponent(slug))
      .then((r) => {
        if (live) {
          setPage(r.data);
          document.title = r.data.seoTitle || r.data.title;
          let tag = document.querySelector('meta[name="description"]');
          if (!tag) {
            tag = document.createElement("meta");
            tag.name = "description";
            document.head.append(tag);
          }
          tag.content = r.data.seoDescription || "";
        }
      })
      .catch(() => live && setError("Page not published or unavailable."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [slug]);

  return (
    <>
      <SiteHeader />
      <main style={{ minHeight: "55vh" }}>
        {loading ? (
          <p className="container">Loading page…</p>
        ) : error ? (
          <section className="container">
            <h1>{error}</h1>
            <Link to="/">Home</Link>
          </section>
        ) : page?.sections ? (
          <SectionRenderer sections={page.sections} page={page} />
        ) : (
          page && (
            <div className="container cms-public-section">
              <h1>{page.title}</h1>
              {page.mediaUrl && <img src={page.mediaUrl} alt={page.title} />}
              <p className="cms-prose">{page.content}</p>
            </div>
          )
        )}
      </main>
      <SiteFooter />
    </>
  );
}