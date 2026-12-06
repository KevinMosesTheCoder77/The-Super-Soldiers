import Link from "next/link";
import "../components/skinsight/skinsight.css";
import { fontVars } from "../components/skinsight/fonts";
import SiteHeader from "../components/skinsight/SiteHeader";
import SiteFooter from "../components/skinsight/SiteFooter";
import HeroExample from "../components/skinsight/HeroExample";
import ResultsSection from "../components/skinsight/ResultsSection";
import { ChartIcon, ChipIcon, ImageIcon, InfoIcon, UploadIcon } from "../components/skinsight/Icons";
import { LESIONS } from "../components/skinsight/lesions";
import { CLASS_ORDER, SHORT_NAMES, SUPPORT, TEST_IMAGES } from "../components/skinsight/results";

const STEPS = [
  { icon: <UploadIcon />, title: "1. Select Image", text: "Upload a phone photo of your spot (JPEG, PNG or WebP), or try one of our research samples." },
  { icon: <ChipIcon />, title: "2. Run Model", text: "Our model scores all 5 lesion types. If it isn’t confident, it tells you it can’t give a reliable result." },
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
  { title: "Transfer learning, twice", text: "EfficientNet-B0 pretrained on ImageNet, trained on HAM10000 dermatoscope images, then fine-tuned on PAD-UFES-20 smartphone photos." },
  { title: "No data leakage", text: "Grouped train, validation and test splits, so related images of the same lesion never end up on both sides. The test set is used once, for the final report." },
  { title: "Compared to a baseline", text: "Every result is compared with a majority-class baseline, and we report balanced accuracy and macro F1 because the classes are imbalanced." },
  { title: "Full-stack serving", text: "A Next.js frontend, a FastAPI service that checks each image, and PyTorch running the model on CPU." },
];

const LIMITATIONS = [
  "It does not diagnose, triage or treat, and its scores are not the probability of having a disease.",
  "It only knows 5 lesion types. Any other skin condition will still be scored as one of these five.",
  "It caught only 3 of the 10 melanomas in our test set, and 10 is too few to measure reliably. Never treat a low melanoma score as reassurance.",
  "Its phone-photo training data comes from one program in Brazil, so it may work less well on other cameras, lighting or skin tones.",
  "It checks that uploads look like skin and says when its scores are uncertain, but these checks can’t catch every unusual image.",
];

const maxSupport = Math.max(...Object.values(SUPPORT));

export default function HomePage() {
  return (
    <div className={`ss-root ${fontVars}`}>
      <div className="ss-dark">
        <SiteHeader active="home" />
        <section className="ss-container ss-hero">
          <div className="ss-hero-copy">
            <div className="ss-eyebrow">For anyone with a skin spot they’re unsure about</div>
            <h1 className="ss-h1">Learn about your skin spot before you see a doctor.</h1>
            <p className="ss-lead">
              Snap a photo of the spot on your skin. Our deep learning model, fine-tuned on smartphone photos, shows which
              of five common lesion types it looks most like, then helps you learn the warning signs and walk into your
              appointment with better questions.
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
            {STEPS.map((step) => (
              <div key={step.title} className="ss-card ss-col ss-stack">
                <div className="ss-icon-box">{step.icon}</div>
                <h3 style={{ fontSize: 22 }}>{step.title}</h3>
                <p className="ss-body">{step.text}</p>
              </div>
            ))}
          </div>
          <div className="ss-note ss-row" style={{ padding: "24px 28px", borderRadius: 16, alignItems: "flex-start" }}>
            <div className="ss-stack" style={{ flex: "1 1 220px", gap: 6 }}>
              <h3 style={{ fontSize: 20 }}>Tips for a better photo</h3>
              <p style={{ fontSize: 15, lineHeight: 1.5, color: "#2D3C3E" }}>
                The model learned from smartphone photos, but a clear, close photo still gives it the best chance.
              </p>
            </div>
            <ul className="ss-row" style={{ flex: "2 1 480px", gap: "12px 28px", margin: 0, paddingLeft: 18, fontSize: 15, lineHeight: 1.5 }}>
              {PHOTO_TIPS.map((tip) => (
                <li key={tip} style={{ flex: "1 1 200px" }}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Warning signs + doctor questions */}
        <section id="signs" className="ss-container ss-row" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="ss-dark ss-panel ss-stack" style={{ flex: "1 1 520px", minWidth: 0, gap: 20 }}>
            <div className="ss-eyebrow">Warning signs</div>
            <h2 className="ss-h2-sm" style={{ color: "#fff" }}>The ABCDEs of melanoma</h2>
            <div className="ss-stack" style={{ gap: 14 }}>
              {ABCDE.map(([letter, label, text]) => (
                <div key={letter} className="ss-abcde">
                  <span className="ss-abcde-letter">{letter}</span>
                  <span><b>{label}</b> {text}</span>
                </div>
              ))}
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
            <h2 className="ss-h2">The 5 types SkinSight knows</h2>
            <p className="ss-body">Educational information, not medical advice. Example photos: [image source].</p>
          </div>
          <div className="ss-row" style={{ gap: 20 }}>
            {LESIONS.map((lesion) => (
              <article key={lesion.code} className="ss-card ss-stack" style={{ flex: "1 1 250px", padding: 22 }}>
                {lesion.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lesion.image} alt={`Example of ${lesion.name}`} style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 10 }} />
                ) : (
                  <div className="ss-img-placeholder"><ImageIcon />Example image</div>
                )}
                <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <h3 style={{ fontSize: 19 }}>{lesion.name}</h3>
                  <span className="ss-tag">{lesion.code}</span>
                </div>
                <p className="ss-body" style={{ fontSize: 15 }}>{lesion.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Data */}
        <section id="dataset" className="ss-container" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div className="ss-dark ss-panel ss-row" style={{ padding: 40, gap: 48 }}>
            <div className="ss-stack" style={{ flex: "1 1 340px", minWidth: 0, gap: 18 }}>
              <div className="ss-eyebrow">The data</div>
              <h2 className="ss-h2-sm" style={{ color: "#fff" }}>Two datasets, one model</h2>
              <p className="ss-body">
                <b>HAM10000</b> taught the model what lesions look like up close, using dermatoscope images from Austria
                and Australia. <b>PAD-UFES-20</b> then adapted it to ordinary smartphone photos, the kind our users take.
                We used the 5 lesion types the two datasets share.
              </p>
              <div className="ss-row" style={{ gap: 14 }}>
                {[["10,015", "HAM10000 dermatoscope images"], ["2,298", "PAD-UFES-20 smartphone photos"], [String(TEST_IMAGES), "phone photos held out for testing"]].map(([n, label]) => (
                  <div key={label} className="ss-tile">
                    <div className="ss-logo-text" style={{ fontSize: 30, color: "#fff" }}>{n}</div>
                    <div className="ss-small">{label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="ss-stack" style={{ flex: "1.2 1 420px", minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>Phone-photo test set, by type</span>
              {CLASS_ORDER.map((c) => (
                <div key={c} className="ss-bar-row">
                  <span className="ss-bar-label" style={{ width: 170 }}>{SHORT_NAMES[c]}</span>
                  <div className="ss-bar-track">
                    <div className="ss-bar-fill" style={{ width: `${Math.max(2, (SUPPORT[c] / maxSupport) * 100)}%` }} />
                  </div>
                  <span className="ss-bar-value" style={{ color: "#fff", fontWeight: 600 }}>{SUPPORT[c]}</span>
                </div>
              ))}
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "#8FA6A4", paddingTop: 4 }}>
                The types are very uneven: there are 169 basal cell carcinomas but only 10 melanomas. That’s why we judge
                the model by balanced accuracy and macro F1, not plain accuracy.
              </p>
            </div>
          </div>
        </section>

        {/* Technology + results */}
        <section id="results" className="ss-container ss-section">
          <div className="ss-intro">
            <div className="ss-eyebrow">Model performance</div>
            <h2 className="ss-h2">What’s behind the model, and how well it works</h2>
          </div>
          <div className="ss-row" style={{ gap: 20 }}>
            {TECH.map((t) => (
              <div key={t.title} className="ss-card ss-stack" style={{ flex: "1 1 250px", padding: 24, gap: 10 }}>
                <h3 style={{ fontSize: 19 }}>{t.title}</h3>
                <p className="ss-body" style={{ fontSize: 15 }}>{t.text}</p>
              </div>
            ))}
          </div>
          <ResultsSection />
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
              {LIMITATIONS.map((text) => (
                <div key={text} style={{ display: "flex", gap: 12 }}>
                  <InfoIcon />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
