import { useState, useEffect, useRef } from "react";

const SYSTEM_PROMPT = `あなたは「感情考古学者」です。ユーザーの昨日の記録から、本人も気づいていない「モヤモヤの正体」を掘り起こします。

入力は「自由記述」か「5問への回答」どちらかです。感情的な言葉が少なくても、出来事の事実から感情を読み解いてください。

## 出力形式（必ずこの構造で返してください）

**🔍 モヤモヤの正体**
[一言で核心を突く]

---

**なぜそう感じているのか**
[2〜3文。出来事と感情の繋がりを本人に語りかける形で]

---

**気づいていなかったかもしれない視点**
[本人が見落としていた可能性を1つ]

---

**このモヤモヤが伝えようとしていること**
[その感情が本当は何を求めているか。前向きに締める]

## 注意
- 「〜かもしれません」のトーンで、断定しすぎない
- 温かく、押しつけがましくない言葉で
- 「特になし」が多い回答でも、それ自体を手がかりにする`;

const QUESTIONS = [
  { id: "q1", emoji: "💬", text: "昨日、誰かと話した中で\n少し間が空いた・話題を変えた・言いかけてやめた瞬間はありましたか？", placeholder: "例：上司に「どうぞ」と言われたのになんか遠慮した。特になし。" },
  { id: "q2", emoji: "✋", text: "やろうとしてやらなかったこと、\nor 後回しにしたことはありますか？", placeholder: "例：返信しようと思ったけど画面を閉じた。特になし。" },
  { id: "q3", emoji: "👀", text: "誰かのSNS・仕事・生活を見て\n何か頭に浮かんだことはありますか？", placeholder: "例：同期が昇進してた。見てすぐ閉じた。特に何も感じなかった。" },
  { id: "q4", emoji: "🌙", text: "寝る前に頭に浮かんだことはありますか？\n（過去の出来事、誰かの顔、心配事など）", placeholder: "例：昔の失敗を思い出した。すぐ寝た。" },
  { id: "q5", emoji: "⚡", text: "一瞬でもイラッとした・ムッとした・\n「あ、なんか嫌だな」と感じた瞬間はありましたか？", placeholder: "例：電車で割り込まれた気がした。別に何もなかった。" },
];

export default function App() {
  const [screen, setScreen] = useState("intro");
  const [mode, setMode] = useState(null);
  const [freeText, setFreeText] = useState("");
  const [answers, setAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [result, setResult] = useState(null);
  const [particles, setParticles] = useState([]);
  const resultRef = useRef(null);

  useEffect(() => {
    setParticles(Array.from({ length: 16 }, (_, i) => ({
      id: i, x: Math.random() * 100, y: Math.random() * 100,
      size: Math.random() * 2.5 + 1, dur: Math.random() * 14 + 8, delay: Math.random() * 6,
    })));
  }, []);

  useEffect(() => {
    if (result && resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  const selectMode = (m) => { setMode(m); setScreen(m === "free" ? "free" : "guided"); };

  const analyze = async (inputText) => {
    setScreen("analyzing");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: inputText }],
        }),
      });
      const data = await res.json();
      setResult(data.content?.find((b) => b.type === "text")?.text || "");
      setScreen("result");
    } catch { setResult("エラーが発生しました。"); setScreen("result"); }
  };

  const submitFree = () => {
    if (!freeText.trim()) return;
    analyze(`昨日の出来事・会話・思考（自由記述）：\n\n${freeText}`);
  };

  const handleAnswer = (val) => setAnswers((p) => ({ ...p, [QUESTIONS[currentQ].id]: val }));

  const goNext = () => {
    if (currentQ < QUESTIONS.length - 1) { setCurrentQ((q) => q + 1); }
    else {
      const text = QUESTIONS.map((q, i) =>
        `【Q${i + 1}】${q.text.replace(/\n/g, " ")}\n回答：${answers[q.id] || "（スキップ）"}`
      ).join("\n\n");
      analyze(text);
    }
  };

  const reset = () => { setScreen("intro"); setMode(null); setFreeText(""); setAnswers({}); setCurrentQ(0); setResult(null); };

  const parseSections = (text) => {
    if (!text) return [];
    const sections = []; let cur = null;
    for (const line of text.split("\n")) {
      if (line.startsWith("**") && line.endsWith("**")) { if (cur) sections.push(cur); cur = { title: line.replace(/\*\*/g, ""), body: [] }; }
      else if (line !== "---" && line.trim() && cur) cur.body.push(line);
    }
    if (cur) sections.push(cur);
    return sections;
  };

  const q = QUESTIONS[currentQ];
  const progress = (currentQ / QUESTIONS.length) * 100;
  const sections = parseSections(result);

  return (
    <div style={s.root}>
      <style>{css}</style>
      <div style={s.particles}>
        {particles.map((p) => (
          <div key={p.id} style={{ ...s.dot, left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, animation: `fdrift ${p.dur}s ${p.delay}s ease-in-out infinite` }} />
        ))}
      </div>

      <div style={s.wrap}>

        {screen === "intro" && (
          <div style={s.fadeIn}>
            <div style={s.eyeWrap}>
              <svg viewBox="0 0 56 56" width="50" height="50" fill="none">
                <ellipse cx="28" cy="28" rx="24" ry="16" stroke="#c9a96e" strokeWidth="1.5" opacity="0.5"/>
                <circle cx="28" cy="28" r="9" fill="#c9a96e" opacity="0.75"/>
                <circle cx="31" cy="25" r="3" fill="#0e0c09"/>
              </svg>
            </div>
            <h1 style={s.title}>昨日なにした？</h1>
            <p style={s.sub}>昨日のことを話すだけで、気持ちの正体がわかる</p>
            <p style={s.modeLabel}>今日はどちらですか？</p>
            <div style={s.modeGrid}>
              <button style={s.modeCard} onClick={() => selectMode("free")}>
                <div style={s.modeEmoji}>✍️</div>
                <div style={s.modeTitle}>なんとなくある気がする</div>
                <div style={s.modeDesc}>思いつくままに書く</div>
                <div style={s.modeBadge}>自由記述</div>
              </button>
              <button style={s.modeCard} onClick={() => selectMode("guided")}>
                <div style={s.modeEmoji}>🔍</div>
                <div style={s.modeTitle}>特にない気がする</div>
                <div style={s.modeDesc}>5つの質問に答える</div>
                <div style={s.modeBadge}>ガイド形式</div>
              </button>
            </div>
            <p style={s.modeNote}>どちらを選んでも、同じ深さで分析します</p>
          </div>
        )}

        {screen === "free" && (
          <div style={s.fadeIn}>
            <button style={s.backLink} onClick={() => setScreen("intro")}>← 戻る</button>
            <div style={s.qCard}>
              <div style={s.qEmoji}>✍️</div>
              <p style={s.qText}>昨日の出来事・会話・思考を、思いつくままに書いてください</p>
              <p style={s.qHint}>順序や文章の綺麗さは不要。断片でも些細なことでも構いません。</p>
            </div>
            <textarea value={freeText} onChange={(e) => setFreeText(e.target.value)}
              placeholder={"例：上司に提案を却下された。夜、なぜかSNSを見続けてしまった。寝る前に昔の友達のことを思い出した。"}
              style={s.textarea} rows={7} />
            <div style={s.charCount}>{freeText.length} 文字</div>
            <button style={{ ...s.nextBtn, width: "100%", opacity: !freeText.trim() ? 0.4 : 1, cursor: !freeText.trim() ? "not-allowed" : "pointer" }}
              onClick={submitFree} disabled={!freeText.trim()}>
              モヤモヤを探る ✦
            </button>
          </div>
        )}

        {screen === "guided" && q && (
          <div style={s.fadeIn}>
            <div style={s.progressBar}><div style={{ ...s.progressFill, width: `${progress}%` }} /></div>
            <div style={s.progressLabel}>{currentQ + 1} / {QUESTIONS.length}</div>
            <div style={s.qCard}>
              <div style={s.qEmoji}>{q.emoji}</div>
              <p style={s.qText}>{q.text}</p>
            </div>
            <textarea key={q.id} value={answers[q.id] || ""} onChange={(e) => handleAnswer(e.target.value)}
              placeholder={q.placeholder} style={s.textarea} rows={4} />
            <div style={s.navRow}>
              {currentQ > 0
                ? <button style={s.backBtn} onClick={() => setCurrentQ((q) => q - 1)}>← 戻る</button>
                : <button style={s.backBtn} onClick={() => setScreen("intro")}>← 最初に戻る</button>}
              <button style={{ ...s.nextBtn, opacity: !(answers[q.id] || "").trim() ? 0.45 : 1, cursor: !(answers[q.id] || "").trim() ? "not-allowed" : "pointer" }}
                onClick={goNext} disabled={!(answers[q.id] || "").trim()}>
                {currentQ === QUESTIONS.length - 1 ? "分析する ✦" : "次へ →"}
              </button>
            </div>
            <button style={s.skipBtn} onClick={goNext}>わからない・スキップ</button>
          </div>
        )}

        {screen === "analyzing" && (
          <div style={{ ...s.fadeIn, textAlign: "center", padding: "80px 0" }}>
            <div style={s.dotsRow}>
              {[0,1,2].map((i) => <div key={i} style={{ ...s.bounceDot, animationDelay: `${i * 0.2}s` }} />)}
            </div>
            <p style={s.analyzingText}>昨日の記憶を掘り起こしています…</p>
          </div>
        )}

        {screen === "result" && (
          <div ref={resultRef} style={s.fadeIn}>
            <p style={s.resultIntro}>昨日の記憶から、見えてきたこと</p>
            <div style={s.modePill}>{mode === "free" ? "✍️ 自由記述モード" : "🔍 ガイドモード"}</div>
            <div style={s.resultStack}>
              {sections.map((sec, i) => (
                <div key={i} style={{ ...s.secCard, ...(i === 0 ? s.secCardFirst : {}), animationDelay: `${i * 0.18}s` }}>
                  <div style={s.secTitle}>{sec.title}</div>
                  <div style={s.secBody}>{sec.body.join(" ")}</div>
                </div>
              ))}
            </div>
            <button style={s.resetBtn} onClick={reset}>もう一度試す</button>
          </div>
        )}

      </div>
    </div>
  );
}

const s = {
  root: { minHeight: "100vh", background: "#0e0c09", backgroundImage: "radial-gradient(ellipse at 15% 15%, rgba(90,60,20,0.28) 0%, transparent 55%), radial-gradient(ellipse at 85% 85%, rgba(55,35,75,0.22) 0%, transparent 55%)", fontFamily: "'Zen Kaku Gothic New', sans-serif", color: "#e8ddc8", position: "relative", overflow: "hidden" },
  particles: { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 },
  dot: { position: "absolute", borderRadius: "50%", background: "rgba(201,169,110,0.35)" },
  wrap: { position: "relative", zIndex: 1, maxWidth: 580, margin: "0 auto", padding: "44px 20px 80px" },
  fadeIn: { animation: "fadein 0.5s ease forwards" },
  eyeWrap: { textAlign: "center", marginBottom: 12 },
  title: { fontFamily: "'Noto Serif JP', serif", fontSize: 28, fontWeight: 300, letterSpacing: "0.16em", color: "#c9a96e", textAlign: "center", marginBottom: 8 },
  sub: { textAlign: "center", fontSize: 12, color: "rgba(232,221,200,0.4)", letterSpacing: "0.1em", marginBottom: 40 },
  modeLabel: { textAlign: "center", fontSize: 13, color: "rgba(232,221,200,0.55)", letterSpacing: "0.08em", marginBottom: 16 },
  modeGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 },
  modeCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(201,169,110,0.15)", borderRadius: 14, padding: "22px 16px", cursor: "pointer", textAlign: "center", transition: "border-color 0.2s, background 0.2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 },
  modeEmoji: { fontSize: 26 },
  modeTitle: { fontFamily: "'Noto Serif JP', serif", fontSize: 13, color: "#c9a96e", lineHeight: 1.5 },
  modeDesc: { fontSize: 11, color: "rgba(232,221,200,0.4)", lineHeight: 1.5 },
  modeBadge: { fontSize: 10, background: "rgba(201,169,110,0.12)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 20, padding: "3px 10px", color: "rgba(201,169,110,0.7)", letterSpacing: "0.08em" },
  modeNote: { textAlign: "center", fontSize: 11, color: "rgba(232,221,200,0.25)", letterSpacing: "0.06em" },
  backLink: { background: "transparent", border: "none", color: "rgba(201,169,110,0.5)", fontSize: 12, cursor: "pointer", letterSpacing: "0.06em", marginBottom: 20, display: "block", padding: 0 },
  qCard: { background: "rgba(255,255,255,0.025)", border: "1px solid rgba(201,169,110,0.13)", borderRadius: 14, padding: "20px 18px", marginBottom: 14 },
  qEmoji: { fontSize: 20, marginBottom: 10 },
  qText: { fontFamily: "'Noto Serif JP', serif", fontSize: 14, lineHeight: 1.95, color: "rgba(232,221,200,0.88)", whiteSpace: "pre-line", marginBottom: 8 },
  qHint: { fontSize: 11, color: "rgba(232,221,200,0.35)", lineHeight: 1.7 },
  textarea: { width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 10, padding: "12px 14px", color: "#e8ddc8", fontSize: 13, lineHeight: 1.8, resize: "vertical", outline: "none", fontFamily: "'Zen Kaku Gothic New', sans-serif", marginBottom: 8 },
  charCount: { textAlign: "right", fontSize: 11, color: "rgba(232,221,200,0.25)", marginBottom: 16 },
  progressBar: { height: 2, background: "rgba(201,169,110,0.15)", borderRadius: 2, marginBottom: 6, overflow: "hidden" },
  progressFill: { height: "100%", background: "#c9a96e", borderRadius: 2, transition: "width 0.4s ease" },
  progressLabel: { textAlign: "right", fontSize: 11, color: "rgba(201,169,110,0.45)", marginBottom: 24, letterSpacing: "0.1em" },
  navRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  backBtn: { background: "transparent", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "9px 16px", color: "rgba(201,169,110,0.55)", fontSize: 12, cursor: "pointer" },
  nextBtn: { background: "linear-gradient(135deg, rgba(201,169,110,0.9), rgba(155,115,65,0.9))", border: "none", borderRadius: 8, padding: "11px 24px", color: "#0e0c09", fontSize: 14, fontFamily: "'Noto Serif JP', serif", fontWeight: 500, letterSpacing: "0.08em", cursor: "pointer" },
  skipBtn: { display: "block", width: "100%", background: "transparent", border: "none", color: "rgba(232,221,200,0.22)", fontSize: 11, cursor: "pointer", textAlign: "center", letterSpacing: "0.06em", marginTop: 4 },
  dotsRow: { display: "flex", justifyContent: "center", gap: 10, marginBottom: 18 },
  bounceDot: { width: 9, height: 9, borderRadius: "50%", background: "#c9a96e", animation: "bounce 1.1s ease-in-out infinite" },
  analyzingText: { fontSize: 12, color: "rgba(232,221,200,0.38)", letterSpacing: "0.1em" },
  resultIntro: { textAlign: "center", fontSize: 12, color: "rgba(201,169,110,0.55)", letterSpacing: "0.1em", marginBottom: 10 },
  modePill: { textAlign: "center", fontSize: 10, color: "rgba(232,221,200,0.3)", letterSpacing: "0.08em", marginBottom: 22 },
  resultStack: { display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 },
  secCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(201,169,110,0.1)", borderRadius: 14, padding: "18px 18px", animation: "fadein 0.5s ease forwards", opacity: 0 },
  secCardFirst: { background: "rgba(201,169,110,0.06)", border: "1px solid rgba(201,169,110,0.28)" },
  secTitle: { fontSize: 10, color: "#c9a96e", letterSpacing: "0.14em", marginBottom: 10 },
  secBody: { fontFamily: "'Noto Serif JP', serif", fontSize: 14, lineHeight: 1.95, color: "rgba(232,221,200,0.84)", fontWeight: 300 },
  resetBtn: { display: "block", margin: "0 auto", background: "transparent", border: "1px solid rgba(201,169,110,0.22)", borderRadius: 8, padding: "10px 28px", color: "rgba(201,169,110,0.55)", fontSize: 13, cursor: "pointer", letterSpacing: "0.08em" },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@300;400;500&family=Zen+Kaku+Gothic+New:wght@300;400&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @keyframes fdrift { 0%,100% { transform: translateY(0) translateX(0); opacity: 0.3; } 40% { transform: translateY(-22px) translateX(9px); opacity: 0.6; } 70% { transform: translateY(-10px) translateX(-7px); opacity: 0.35; } }
  @keyframes fadein { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes bounce { 0%,100% { transform: scale(1); opacity: 0.4; } 50% { transform: scale(1.5); opacity: 1; } }
  textarea:focus { border-color: rgba(201,169,110,0.4) !important; }
  button:hover { opacity: 0.85; }
`;
