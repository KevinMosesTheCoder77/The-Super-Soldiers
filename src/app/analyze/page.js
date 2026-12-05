import "../../components/skinsight/skinsight.css";
import { fontVars } from "../../components/skinsight/fonts";
import SiteHeader from "../../components/skinsight/SiteHeader";
import SiteFooter from "../../components/skinsight/SiteFooter";
import AnalyzeClient from "../../components/skinsight/AnalyzeClient";
export const metadata = {
    title: "Analyze a photo · SkinSight",
};
export default function AnalyzePage() {
    return (<div className={`ss-root ${fontVars}`}>
      <SiteHeader active="analyze"/>
      <main>
        <div className="ss-container ss-stack" style={{ paddingTop: 48, paddingBottom: 24, gap: 10 }}>
          <h1 style={{ fontSize: 40, lineHeight: 1.1 }}>Analyze a photo</h1>
          <p className="ss-body" style={{ fontSize: 17, maxWidth: 720 }}>
            Upload a photo of a skin spot to see which of seven lesion types it looks most like. This is for learning
            only. It can’t tell you whether a spot is safe.
          </p>
        </div>
        <AnalyzeClient />
      </main>
      <SiteFooter />
    </div>);
}
