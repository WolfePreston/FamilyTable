import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  Heart,
  ImagePlus,
  Leaf,
  LogIn,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import sunflowerCover from "../images/sunflowerSampler.jpg";
import susanBranchCover from "../images/SusanBranch.jpg";
import { books, courseRoles, getScanUrl, recipes } from "./data";
import type { Recipe } from "./types";

type View = "transcription" | "scan";
const bookCovers: Record<string, string> = {
  "Sunflower Sampler.pdf": sunflowerCover,
  "Susan Branch Recipe Book.pdf": susanBranchCover,
};
const STORE_RECENTS = "family-table:recents";
const STORE_LIKES = "family-table:likes";
const STORE_LIKED = "family-table:liked";
const STORE_VISITOR = "family-table:visitor";

type VisitorProfile = { username: string; email: string };

function getBookCover(source: string) {
  return bookCovers[source];
}

function readList(key: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}
function readLikes(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STORE_LIKES) ?? "{}");
  } catch {
    return {};
  }
}
function readVisitor(): VisitorProfile | null {
  try {
    const visitor = JSON.parse(localStorage.getItem(STORE_VISITOR) ?? "null");
    return visitor?.username && visitor?.email ? visitor : null;
  } catch {
    return null;
  }
}
function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function termMatches(text: string, term: string) {
  const normalized = normalizeSearch(text);
  return (
    normalized.includes(term) ||
    normalized
      .split(" ")
      .some(
        (word) =>
          word === term || word.startsWith(term) || word.startsWith(`${term}s`),
      )
  );
}

function fuzzyScore(recipe: Recipe, query: string) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return 0;

  const terms = normalizedQuery.split(" ").filter(Boolean);
  const title = normalizeSearch(recipe.title);
  const ingredientText = normalizeSearch(recipe.ingredients.join(" "));
  const tags = normalizeSearch((recipe.tags ?? []).join(" "));
  const facets = normalizeSearch(
    Object.values(recipe.facets ?? {})
      .flat()
      .join(" "),
  );
  const book = normalizeSearch(recipe.source);
  const fields = [title, ingredientText, tags, facets, book];

  // Every search word must be found somewhere, while allowing prefixes such as
  // "cookie" to match the cookbook's "cookies" entries.
  if (
    !terms.every((term) => fields.some((field) => termMatches(field, term)))
  ) {
    return 0;
  }

  let score = title === normalizedQuery ? 1000 : 0;
  if (title.includes(normalizedQuery)) score += 500;
  terms.forEach((term) => {
    if (termMatches(title, term)) score += 200;
    if (termMatches(ingredientText, term)) score += 45;
    if (termMatches(tags, term)) score += 35;
    if (termMatches(facets, term)) score += 30;
    if (termMatches(book, term)) score += 10;
  });
  return Math.max(score, 1);
}

export default function App() {
  const [query, setQuery] = useState("");
  const [book, setBook] = useState("All cookbooks");
  const [tag, setTag] = useState("All types");
  const [selected, setSelected] = useState<Recipe | null>(null);
  const [view, setView] = useState<View>("transcription");
  const [recents, setRecents] = useState<string[]>(readList(STORE_RECENTS));
  const [likes, setLikes] = useState<Record<string, number>>(readLikes);
  const [likedRecipes, setLikedRecipes] = useState<string[]>(
    readList(STORE_LIKED),
  );
  const [visitor, setVisitor] = useState<VisitorProfile | null>(readVisitor);
  const [showSuggest, setShowSuggest] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [pendingSuggestion, setPendingSuggestion] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState(false);

  useEffect(
    () => localStorage.setItem(STORE_RECENTS, JSON.stringify(recents)),
    [recents],
  );
  useEffect(
    () => localStorage.setItem(STORE_LIKES, JSON.stringify(likes)),
    [likes],
  );
  useEffect(
    () => localStorage.setItem(STORE_LIKED, JSON.stringify(likedRecipes)),
    [likedRecipes],
  );

  const results = useMemo(
    () =>
      recipes
        .filter(
          (recipe) =>
            book === "All cookbooks" ||
            book === "Most popular" ||
            recipe.source === book,
        )
        .filter(
          (recipe) =>
            tag === "All types" || recipe.facets?.course_role?.includes(tag),
        )
        .map((recipe) => ({ recipe, score: fuzzyScore(recipe, query) }))
        .filter(({ score }) => !query.trim() || score > 0)
        .sort((a, b) => {
          if (book === "Most popular") {
            return (
              (likes[b.recipe.id] ?? 0) - (likes[a.recipe.id] ?? 0) ||
              b.score - a.score ||
              a.recipe.title.localeCompare(b.recipe.title)
            );
          }
          return (
            b.score - a.score || a.recipe.title.localeCompare(b.recipe.title)
          );
        })
        .map(({ recipe }) => recipe),
    [book, likes, query, tag],
  );
  const displayedResults = results.slice(0, 80);

  function openRecipe(recipe: Recipe) {
    setSelected(recipe);
    setView("transcription");
    setRecents((current) =>
      [recipe.id, ...current.filter((id) => id !== recipe.id)].slice(0, 8),
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function toggleLike(id: string) {
    const alreadyLiked = likedRecipes.includes(id);
    setLikedRecipes((current) =>
      alreadyLiked ? current.filter((item) => item !== id) : [...current, id],
    );
    setLikes((current) => ({
      ...current,
      [id]: Math.max(0, (current[id] ?? 0) + (alreadyLiked ? -1 : 1)),
    }));
  }
  function selectBook(nextBook: string) {
    setBook(nextBook);
    setTag("All types");
  }
  function requestSuggestion() {
    if (visitor) {
      setShowSuggest(true);
    } else {
      setPendingSuggestion(true);
      setShowSignIn(true);
    }
  }
  function requestPhoto() {
    if (visitor) {
      setShowPhoto(true);
    } else {
      setPendingPhoto(true);
      setShowSignIn(true);
    }
  }
  function closeSignIn() {
    setShowSignIn(false);
    setPendingSuggestion(false);
    setPendingPhoto(false);
  }
  function completeVisitorSignIn(profile: VisitorProfile) {
    setVisitor(profile);
    localStorage.setItem(STORE_VISITOR, JSON.stringify(profile));
    setShowSignIn(false);
    if (pendingSuggestion) {
      setShowSuggest(true);
      setPendingSuggestion(false);
    }
    if (pendingPhoto) {
      setShowPhoto(true);
      setPendingPhoto(false);
    }
  }

  if (selected)
    return (
      <>
        <RecipeDetail
          recipe={selected}
          view={view}
          setView={setView}
          liked={likedRecipes.includes(selected.id)}
          likeCount={likes[selected.id] ?? 0}
          onBack={() => setSelected(null)}
          onLike={() => toggleLike(selected.id)}
          onSuggest={requestSuggestion}
          onPhoto={requestPhoto}
          visitor={visitor}
          showSuggest={showSuggest}
          closeSuggest={() => setShowSuggest(false)}
          showPhoto={showPhoto}
          closePhoto={() => setShowPhoto(false)}
        />
        {showSignIn && (
          <SignIn
            onClose={closeSignIn}
            onVisitorSignIn={completeVisitorSignIn}
          />
        )}
      </>
    );

  return (
    <main>
      <header className="site-header">
        <div className="brand-mark">
          <Leaf size={18} /> <span>Family Table</span>
        </div>
        <button className="text-button" onClick={() => setShowSignIn(true)}>
          <LogIn size={16} /> {visitor ? visitor.username : "Sign in"}
        </button>
      </header>
      <section className="hero">
        <p className="eyebrow">A living collection of family recipes</p>
        <h1>
          Find the recipe
          <br />
        </h1>
        <p className="hero-copy">
          Search across the cookbooks for the measurements and notes.
        </p>
        <div className="search-wrap">
          <Search size={21} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipes…"
          />
          <kbd>⌘ K</kbd>
        </div>
      </section>
      <section className="library-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The library</p>
            <h2>Cookbooks & recipes</h2>
          </div>
          <span className="result-count">
            {results.length} {results.length === 1 ? "recipe" : "recipes"}
          </span>
        </div>
        <div className="book-scroller">
          <button
            className={
              book === "All cookbooks" ? "book-chip active" : "book-chip"
            }
            onClick={() => selectBook("All cookbooks")}
          >
            <BookOpen size={15} /> All cookbooks
          </button>
          <button
            className={
              book === "Most popular" ? "book-chip active" : "book-chip"
            }
            onClick={() => selectBook("Most popular")}
          >
            <Heart size={15} /> Most popular
          </button>
          {books.map((item) => (
            <button
              className={book === item ? "book-chip active" : "book-chip"}
              key={item}
              onClick={() => selectBook(item)}
            >
              {item.replace(".pdf", "")}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <select value={tag} onChange={(e) => setTag(e.target.value)}>
            <option>All types</option>
            {courseRoles.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="content-grid">
          <div className="recipe-list" key={book}>
            {displayedResults.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                liked={likedRecipes.includes(recipe.id)}
                likeCount={likes[recipe.id] ?? 0}
                onOpen={() => openRecipe(recipe)}
                onLike={() => toggleLike(recipe.id)}
              />
            ))}
            {!results.length && (
              <div className="empty-state">
                <Sparkles size={25} />
                <h3>Nothing on this page yet.</h3>
                <p>Try a broader ingredient, title, or cookbook name.</p>
              </div>
            )}
          </div>
          <aside className="side-panel">
            <div className="side-card">
              <p className="eyebrow">Recently opened</p>
              {recents.length ? (
                recents.slice(0, 5).map((id) => {
                  const recipe = recipes.find((item) => item.id === id);
                  return (
                    recipe && (
                      <button
                        className="recent-item"
                        key={id}
                        onClick={() => openRecipe(recipe)}
                      >
                        <span>{recipe.title}</span>
                        <ChevronLeft size={15} />
                      </button>
                    )
                  );
                })
              ) : (
                <p className="muted">Recipes you open will appear here.</p>
              )}
            </div>
          </aside>
        </div>
      </section>
      {showSignIn && (
        <SignIn onClose={closeSignIn} onVisitorSignIn={completeVisitorSignIn} />
      )}
    </main>
  );
}

function RecipeCard({
  recipe,
  liked,
  likeCount,
  onOpen,
  onLike,
}: {
  recipe: Recipe;
  liked: boolean;
  likeCount: number;
  onOpen: () => void;
  onLike: () => void;
}) {
  return (
    <article className="recipe-card">
      <button className="card-main" onClick={onOpen}>
        <div className="card-meta">
          <span>{recipe.source.replace(".pdf", "")}</span>
          <span>p. {recipe.page}</span>
        </div>
        <div className="recipe-title-row">
          {getBookCover(recipe.source) && (
            <img
              className="book-cover"
              src={getBookCover(recipe.source)}
              alt={`${recipe.source.replace(".pdf", "")} cover`}
            />
          )}
          <div className="recipe-copy">
            <h3>{recipe.title}</h3>
            <p>
              {recipe.ingredients.slice(0, 3).join(" · ")}
              {recipe.ingredients.length > 3 ? " · …" : ""}
            </p>
            <div className="card-tags">
              {(recipe.tags ?? []).slice(0, 3).map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
        </div>
      </button>
      <button
        className={liked ? "favorite active" : "favorite"}
        aria-label={liked ? "Remove like" : "Like recipe"}
        onClick={onLike}
      >
        <Heart size={17} fill={liked ? "currentColor" : "none"} />
        <span>{likeCount}</span>
      </button>
    </article>
  );
}

function RecipeDetail({
  recipe,
  view,
  setView,
  liked,
  likeCount,
  onBack,
  onLike,
  onSuggest,
  onPhoto,
  visitor,
  showSuggest,
  closeSuggest,
  showPhoto,
  closePhoto,
}: {
  recipe: Recipe;
  view: View;
  setView: (view: View) => void;
  liked: boolean;
  likeCount: number;
  onBack: () => void;
  onLike: () => void;
  onSuggest: () => void;
  onPhoto: () => void;
  visitor: VisitorProfile | null;
  showSuggest: boolean;
  closeSuggest: () => void;
  showPhoto: boolean;
  closePhoto: () => void;
}) {
  return (
    <main className="detail-page">
      <header className="site-header">
        <button className="back-button" onClick={onBack}>
          <ChevronLeft size={18} /> Back to recipes
        </button>
        <div className="brand-mark">
          <Leaf size={18} /> <span>Family Table</span>
        </div>
        <button
          className={liked ? "favorite active" : "favorite"}
          aria-label={liked ? "Remove like" : "Like recipe"}
          onClick={onLike}
        >
          <Heart size={17} fill={liked ? "currentColor" : "none"} />
          <span>{likeCount}</span>
        </button>
      </header>
      <div className="detail-wrap">
        <div className="detail-meta">
          <span>{recipe.source.replace(".pdf", "")}</span>
          <span>Original page {recipe.pdf_page ?? recipe.page}</span>
        </div>
        <div className="detail-title-row">
          {getBookCover(recipe.source) && (
            <img
              className="book-cover detail-book-cover"
              src={getBookCover(recipe.source)}
              alt={`${recipe.source.replace(".pdf", "")} cover`}
            />
          )}
          <h1>{recipe.title}</h1>
        </div>
        <div className="tabs">
          <button
            className={view === "transcription" ? "tab active" : "tab"}
            onClick={() => setView("transcription")}
          >
            Transcription
          </button>
          <button
            className={view === "scan" ? "tab active" : "tab"}
            onClick={() => setView("scan")}
          >
            Original scan <span className="scan-dot" />
          </button>
        </div>
        {view === "transcription" ? (
          <Transcription recipe={recipe} />
        ) : (
          <Scan recipe={recipe} />
        )}
        {view === "transcription" && (
          <div className="recipe-actions">
            <button className="suggest-button" onClick={onSuggest}>
              Suggest an edit <Send size={16} />
            </button>
            <button className="photo-button" onClick={onPhoto}>
              <ImagePlus size={16} /> Add a dish photo
            </button>
          </div>
        )}
      </div>
      {showSuggest && (
        <SuggestionModal
          recipe={recipe}
          visitor={visitor!}
          photoOnly={false}
          onClose={closeSuggest}
        />
      )}
      {showPhoto && (
        <SuggestionModal
          recipe={recipe}
          visitor={visitor!}
          photoOnly={true}
          onClose={closePhoto}
        />
      )}
    </main>
  );
}

function Transcription({ recipe }: { recipe: Recipe }) {
  return (
    <div className="transcription">
      <section>
        <h2>Ingredients</h2>
        {recipe.yield && (
          <p className="yield">
            <strong>Yield</strong> {recipe.yield}
          </p>
        )}
        <ul>
          {recipe.ingredients.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Instructions</h2>
        {recipe.instructions.length ? (
          <ol>
            {recipe.instructions.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ol>
        ) : (
          <p className="missing">
            No instructions were transcribed for this recipe.
          </p>
        )}
      </section>
      {recipe.notes && (
        <section className="notes">
          <h2>
            Notes <span>verify</span>
          </h2>
          <p>{recipe.notes}</p>
        </section>
      )}
    </div>
  );
}
function Scan({ recipe }: { recipe: Recipe }) {
  const scanUrl = getScanUrl(recipe.id, recipe.source);

  return (
    <section className="scan-view">
      {scanUrl ? (
        <iframe
          className="scan-pdf"
          src={`${scanUrl}#page=1&view=FitH&toolbar=0&navpanes=0&scrollbar=0`}
          title={`Original scan of ${recipe.title}`}
        />
      ) : (
        <div className="scan-frame">
          <BookOpen size={36} />
          <h2>Original scan</h2>
          <p>
            The scan for <strong>{recipe.id}</strong> has not been uploaded yet.
          </p>
        </div>
      )}
    </section>
  );
}
function SignIn({
  onClose,
  onVisitorSignIn,
}: {
  onClose: () => void;
  onVisitorSignIn: (profile: VisitorProfile) => void;
}) {
  const [showVisitorForm, setShowVisitorForm] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");

  return (
    <div className="modal-backdrop">
      <div className="modal suggestion-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={18} />
        </button>
        <p className="eyebrow">Optional sign in</p>
        <h2>Choose how to sign in.</h2>
        <p>
          Google sign-in will identify you with your Google account. Or use a
          temporary visitor identity with no password.
        </p>
        <button className="google-button" onClick={onClose}>
          <span>G</span> Continue with Google
        </button>
        <div className="modal-divider">or</div>
        {!showVisitorForm ? (
          <button
            className="visitor-button"
            onClick={() => setShowVisitorForm(true)}
          >
            Continue as a visitor
          </button>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onVisitorSignIn({
                username: username.trim(),
                email: email.trim(),
              });
            }}
          >
            <label>
              Temporary username
              <input
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. Jan Doe"
              />
            </label>
            <label>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <button className="submit-button" type="submit">
              Continue
            </button>
          </form>
        )}
        <p className="fine-print">
          Your temporary visitor identity is saved only in this browser in the
          current frontend scaffold.
        </p>
      </div>
    </div>
  );
}
function SuggestionModal({
  recipe,
  visitor,
  photoOnly,
  onClose,
}: {
  recipe: Recipe;
  visitor: VisitorProfile;
  photoOnly: boolean;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal suggestion-modal edit-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={18} />
        </button>
        <p className="eyebrow">
          {photoOnly ? "Community photo" : "Recipe correction"}
        </p>
        <h2>{photoOnly ? "Share a dish photo" : "Suggest an edit"}</h2>
        <p className="modal-intro">
          {photoOnly
            ? "Show us what you made. Your photo will be attached to "
            : "Help us keep this recipe accurate. Your note will be attached to "}
          <strong>{recipe.title}</strong>.
        </p>
        <div
          className="visitor-identity"
          aria-label="Signed-in visitor identity"
        >
          <div>
            <span>Username</span>
            <strong>{visitor.username}</strong>
          </div>
          <div>
            <span>Email</span>
            <strong>{visitor.email}</strong>
          </div>
        </div>
        <div className="edit-form">
          {!photoOnly && (
            <label>
              What should we correct?
              <textarea placeholder="Tell us what you noticed…" />
            </label>
          )}
          {photoOnly && (
            <label className="share-photo-button">
              <ImagePlus size={18} />
              <span>Share a photo</span>
              <input type="file" accept="image/*" />
            </label>
          )}
          <button className="submit-button" onClick={onClose}>
            {photoOnly ? "Submit photo" : "Send suggestion"} <Send size={16} />
          </button>
        </div>
        <p className="fine-print">
          Photos are reviewed privately and only approved images are added in a
          future update.
        </p>
      </div>
    </div>
  );
}
