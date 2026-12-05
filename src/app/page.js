import Link from "next/link";
import "../components/skinsight/skinsight.css";
import { fontVars } from "../components/skinsight/fonts";
import SiteHeader from "../components/skinsight/SiteHeader";
import SiteFooter from "../components/skinsight/SiteFooter";
import HeroExample from "../components/skinsight/HeroExample";
import { ChartIcon, ChipIcon, ImageIcon, InfoIcon, UploadIcon } from "../components/skinsight/Icons";
import { LESIONS } from "../components/skinsight/lesions";
const STEPS = [
    { icon: <UploadIcon />, title: "1. Select Image", text: "Upload a phone photo of your spot (JPEG, PNG or WebP), or try one of our research samples. Images are not saved." },
    { icon: <ChipIcon />, title: "2. Run Model", text: "Our model scores all 7 lesion types and highlights where it looked. If it isn’t confident, it tells you it can’t give a reliable result." },
    { icon: <ChartIcon />, title: "3. Explore Results", text: "Read about that lesion type, check the warning signs, and bring your questions to a doctor." },
];
const PHOTO_TIPS = [
    "Get close so the spot fills most of the frame",
    "Use bright, even daylight, no flash",
    "Tap to focus and hold the phone steady",
    "Have a clip-on magnifying lens? Use it",
];
const ABCDE = [
    ["A", "Asymmetry:", "one half doesn’t match the other."],
    ["B", "Border:", "edges are ragged, blurry or uneven."],
    ["C", "Color:", "several shades of brown, black, red, white or blue."],
    ["D", "Diameter:", "larger than about 6 mm, the size of a pencil eraser."],
    ["E", "Evolving:", "changing in size, shape or color."],
];
const DOCTOR_QUESTIONS = [
    "What type of spot do you think this is?",
    "Does it need a biopsy, or can we watch it?",
    "What changes should make me come back sooner?",
    "How often should I get my skin checked?",
    "Should I see a dermatologist?",
];
const TECH = [
    { title: "Transfer learning", text: "EfficientNet-B0, pretrained on ImageNet, with a new seven-class output layer. We train the head first, then fine-tune selected layers." },
    { title: "No data leakage", text: "A 70 / 15 / 15 split grouped by lesion_id, so no lesion appears in more than one split. Fixed seed, saved manifests." },
    { title: "Compared to a baseline", text: "Every result is compared with simpler models. The best checkpoint is chosen by validation macro F1." },
    { title: "Full-stack serving", text: "A Next.js frontend, a FastAPI service that checks images, and PyTorch running the model on CPU." },
];
// Fill these in from your real evaluation results (balanced accuracy on the test set), e.g. "61.2%".
// Leave as null until you have real numbers. Never type in made-up values.
const RESULTS = [
    { label: "Majority-class baseline", value: null },
    { label: "Logistic regression", value: null },
    { label: "EfficientNet-B0 (ours)", value: null, ours: true },
    { label: "Ours, on phone photos", value: null },
];
const LIMITATIONS = [
    "It does not diagnose, triage or treat, and its scores are not the probability of having a disease.",
    "It was trained on dermoscopic images, because public phone-photo datasets are small and don’t match these seven categories. Phone photos show less detail, so results on them can be less accurate.",
    "HAM10000 comes mostly from patients in Austria and Australia, so the model may work less well on darker skin tones.",
    "When its scores are uncertain, it says it cannot give a reliable classification.",
];
const maxCount = Math.max(...LESIONS.map((l) => l.count));
export default function HomePage() {
    return (<div className={`ss-root ${fontVars}`}>
      <div className="ss-dark">
        <SiteHeader active="home"/>
        <section className="ss-container ss-hero">
          <div className="ss-hero-copy">
            <div className="ss-eyebrow">For anyone with a skin spot they’re unsure about</div>
            <h1 className="ss-h1">Learn about your skin spot before you see a doctor.</h1>
            <p className="ss-lead">
              Snap a photo of the spot on your skin. Our deep learning model shows which of seven common lesion types it
              looks most like, then helps you learn the warning signs and walk into your appointment with better
              questions.
            </p>
            <div className="ss-row" style={{ gap: 14, paddingTop: 8 }}>
              <Link href="/analyze" className="ss-btn ss-btn-primary">Analyze a Photo →</Link>
              <a href="#how" className="ss-btn ss-btn-ghost">How It Works</a>
            </div>
            <p className="ss-small" style={{ color: "#8FA6A4" }}>
              For education and research only. Not a medical device. SkinSight never tells you a spot is safe.
            </p>
          </div>
          <HeroExample />
        </section>
      </div>

      <main>
        {/* How it works */}
        <section id="how" className="ss-container ss-section" style={{ paddingTop: 96 }}>
          <div className="ss-intro">
            <div className="ss-eyebrow">How it works</div>
            <h2 className="ss-h2">From “what is this?” to a better doctor visit</h2>
          </div>
          <div className="ss-row">
            {STEPS.map((step) => (<div key={step.title} className="ss-card ss-col ss-stack">
                <div className="ss-icon-box">{step.icon}</div>
                <h3 style={{ fontSize: 22 }}>{step.title}</h3>
                <p className="ss-body">{step.text}</p>
              </div>))}
          </div>
          <div className="ss-note ss-row" style={{ padding: "24px 28px", borderRadius: 16, alignItems: "flex-start" }}>
            <div className="ss-stack" style={{ flex: "1 1 220px", gap: 6 }}>
              <h3 style={{ fontSize: 20 }}>Tips for a better photo</h3>
              <p style={{ fontSize: 15, lineHeight: 1.5, color: "#2D3C3E" }}>
                Our model learned from close-up dermatoscope images, so the closer your photo is to that, the better.
              </p>
            </div>
            <ul className="ss-row" style={{ flex: "2 1 480px", gap: "12px 28px", margin: 0, paddingLeft: 18, fontSize: 15, lineHeight: 1.5 }}>
              {PHOTO_TIPS.map((tip) => (<li key={tip} style={{ flex: "1 1 200px" }}>{tip}</li>))}
            </ul>
          </div>
        </section>

        {/* Warning signs + doctor questions */}
        <section id="signs" className="ss-container ss-row" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="ss-dark ss-panel ss-stack" style={{ flex: "1 1 520px", minWidth: 0, gap: 20 }}>
            <div className="ss-eyebrow">Warning signs</div>
            <h2 className="ss-h2-sm" style={{ color: "#fff" }}>The ABCDEs of melanoma</h2>
            <div className="ss-stack" style={{ gap: 14 }}>
              {ABCDE.map(([letter, label, text]) => (<div key={letter} className="ss-abcde">
                  <span className="ss-abcde-letter">{letter}</span>
                  <span><b>{label}</b> {text}</span>
                </div>))}
            </div>
          </div>
          <div className="ss-card ss-panel ss-stack" style={{ flex: "1 1 420px", minWidth: 0, gap: 20 }}>
            <div className="ss-eyebrow">Your appointment</div>
            <h2 className="ss-h2-sm">Questions to ask your doctor</h2>
            <ul className="ss-stack" style={{ margin: 0, paddingLeft: 20, fontSize: 16, lineHeight: 1.5, color: "#2D3C3E" }}>
              {DOCTOR_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </div>
        </section>

        {/* Lesion guide */}
        <section id="guide" className="ss-container ss-section">
          <div className="ss-intro">
            <div className="ss-eyebrow">Lesion guide</div>
            <h2 className="ss-h2">The 7 types SkinSight knows</h2>
            <p className="ss-body">Educational information, not medical advice. Example photos: [image source].</p>
          </div>
          <div className="ss-row" style={{ gap: 20 }}>
            {LESIONS.map((lesion) => (<article key={lesion.code} className="ss-card ss-stack" style={{ flex: "1 1 250px", padding: 22 }}>
                {lesion.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lesion.image} alt={`Example of ${lesion.name}`} style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 10 }}/>) : (<div className="ss-img-placeholder"><ImageIcon />HAM10000 example image</div>)}
                <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <h3 style={{ fontSize: 19 }}>{lesion.name}</h3>
                  <span className="ss-tag">{lesion.code}</span>
                </div>
                <p className="ss-body" style={{ fontSize: 15 }}>{lesion.description}</p>
              </article>))}
          </div>
        </section>

        {/* Dataset */}
        <section id="dataset" className="ss-container" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="ss-dark ss-panel ss-row" style={{ padding: 40, gap: 48 }}>
            <div className="ss-stack" style={{ flex: "1 1 340px", minWidth: 0, gap: 18 }}>
              <div className="ss-eyebrow">The dataset</div>
              <h2 className="ss-h2-sm" style={{ color: "#fff" }}>HAM10000 at a glance</h2>
              <p className="ss-body">
                “Human Against Machine with 10000 training images”: dermoscopic images collected over 20 years at the
                Medical University of Vienna, Austria, and a skin cancer practice in Queensland, Australia.
              </p>
              <div className="ss-row" style={{ gap: 14 }}>
                {[["10,015", "images"], ["7", "lesion categories"], ["53.3%", "confirmed by histopathology"]].map(([n, label]) => (<div key={label} className="ss-tile">
                    <div className="ss-logo-text" style={{ fontSize: 30, color: "#fff" }}>{n}</div>
                    <div className="ss-small">{label}</div>
                  </div>))}
              </div>
            </div>
            <div className="ss-stack" style={{ flex: "1.2 1 420px", minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>Images per category</span>
              {LESIONS.map((lesion) => (<div key={lesion.code} className="ss-bar-row">
                  <span className="ss-bar-label" style={{ width: 200 }}>
                    {lesion.name} <span style={{ color: "#8FA6A4" }}>({lesion.code})</span>
                  </span>
                  <div className="ss-bar-track">
                    <div className="ss-bar-fill" style={{ width: `${Math.max(1.5, (lesion.count / maxCount) * 100)}%` }}/>
                  </div>
                  <span className="ss-bar-value" style={{ color: "#fff", fontWeight: 600 }}>{lesion.count.toLocaleString("en-US")}</span>
                </div>))}
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "#8FA6A4", paddingTop: 4 }}>
                Moles make up about two-thirds of the images, so we train with class weights and judge the model by macro
                F1 and balanced accuracy, not plain accuracy.
              </p>
            </div>
          </div>
        </section>

        {/* Technology + results */}
        <section id="results" className="ss-container ss-section">
          <div className="ss-intro">
            <div className="ss-eyebrow">The technology</div>
            <h2 className="ss-h2">What’s behind the model</h2>
          </div>
          <div className="ss-row" style={{ gap: 20 }}>
            {TECH.map((t) => (<div key={t.title} className="ss-card ss-stack" style={{ flex: "1 1 250px", padding: 24, gap: 10 }}>
                <h3 style={{ fontSize: 19 }}>{t.title}</h3>
                <p className="ss-body" style={{ fontSize: 15 }}>{t.text}</p>
              </div>))}
          </div>
          <div className="ss-card ss-panel ss-row" style={{ gap: 40 }}>
            <div className="ss-stack" style={{ flex: "1 1 320px", minWidth: 0 }}>
              <h3 style={{ fontSize: 26 }}>Our model vs. simpler models</h3>
              <p className="ss-body" style={{ fontSize: 15 }}>
                Balanced accuracy on the held-out test set. Results will appear here once training and evaluation are
                complete.
              </p>
            </div>
            <div className="ss-stack" style={{ flex: "1 1 460px", minWidth: 0, gap: 16, justifyContent: "center" }}>
              {RESULTS.map((r) => (<div key={r.label} className="ss-stack" style={{ gap: 6 }}>
                  <div className="ss-row" style={{ justifyContent: "space-between", fontSize: 15, fontWeight: r.ours ? 600 : 400 }}>
                    <span>{r.label}</span>
                    <span style={{ color: r.value ? "#0E7C70" : "#4A5B5D", fontWeight: r.value ? 600 : 400 }}>
                      {r.value ?? "Not available yet"}
                    </span>
                  </div>
                  <div className="ss-bar-track" style={{ height: 14 }}>
                    {r.value && <div className={`ss-bar-fill${r.ours ? " is-top" : ""}`} style={{ width: r.value }}/>}
                  </div>
                </div>))}
            </div>
          </div>
        </section>

        {/* Responsible AI */}
        <section id="about" className="ss-container" style={{ paddingTop: 48, paddingBottom: 96 }}>
          <div className="ss-dark ss-panel ss-row" style={{ padding: 44, gap: 48 }}>
            <div className="ss-stack" style={{ flex: "1 1 340px", minWidth: 0, gap: 14 }}>
              <div className="ss-eyebrow">Responsible AI</div>
              <h2 className="ss-h2-sm" style={{ color: "#fff" }}>What SkinSight can’t do</h2>
              <p className="ss-body">
                If you have a real concern about your skin, see a qualified healthcare professional, whatever this model
                shows.
              </p>
            </div>
            <div className="ss-stack" style={{ flex: "1.3 1 420px", minWidth: 0, gap: 16, fontSize: 15, lineHeight: 1.6 }}>
              {LIMITATIONS.map((text) => (<div key={text} style={{ display: "flex", gap: 12 }}>
                  <InfoIcon />
                  <span>{text}</span>
                </div>))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>);
}
