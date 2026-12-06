// Set this to your repo's URL once it is public, e.g. "https://github.com/KevinMosesTheCoder77/The-Super-Soldiers".
const GITHUB_URL = null;
export default function SiteFooter() {
    return (<footer className="ss-dark">
      <div className="ss-container ss-row" style={{ paddingTop: 44, paddingBottom: 44, justifyContent: "space-between", gap: 32 }}>
        <div className="ss-stack" style={{ flex: "1 1 320px", gap: 8 }}>
          <span className="ss-logo-text" style={{ color: "#fff", fontSize: 18 }}>SkinSight</span>
          <p className="ss-small">
            An educational research prototype by the App Dev Club at the University of Maryland. Not a medical device.
          </p>
          {GITHUB_URL ? (<a href={GITHUB_URL} style={{ color: "#5FD3C4" }}>GitHub repository</a>) : null}
        </div>
        <div className="ss-stack ss-small" style={{ flex: "1.5 1 420px", gap: 8 }}>
          <span style={{ fontWeight: 600, color: "#fff" }}>Dataset citations</span>
          <p>
            Tschandl P, Rosendahl C, Kittler H. The HAM10000 dataset, a large collection of multi-source dermatoscopic
            images of common pigmented skin lesions. Sci Data 5, 180161 (2018).{" "}
            <a href="https://doi.org/10.1038/sdata.2018.161" style={{ color: "#5FD3C4" }}>doi:10.1038/sdata.2018.161</a>
          </p>
          <p>
            Data: Harvard Dataverse,{" "}
            <a href="https://doi.org/10.7910/DVN/DBW86T" style={{ color: "#5FD3C4" }}>doi:10.7910/DVN/DBW86T</a>{" "}
            (CC BY-NC 4.0)
          </p>
          <p>
            Pacheco AGC, Lima GR, Salomão AS, et al. PAD-UFES-20: A skin lesion dataset composed of patient data and
            clinical images collected from smartphones. Data Brief 32, 106221 (2020).{" "}
            <a href="https://doi.org/10.1016/j.dib.2020.106221" style={{ color: "#5FD3C4" }}>doi:10.1016/j.dib.2020.106221</a>
          </p>
        </div>
      </div>
    </footer>);
}
