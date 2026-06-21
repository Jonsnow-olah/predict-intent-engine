import React from 'react';
import { Play, MessageSquare, Shield, Droplet, Mic, Settings, ArrowRight } from 'lucide-react';

interface LandingPageProps {
  onLaunch: () => void;
}

const PieLogo: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="url(#pieGrad)" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    style={{ filter: 'drop-shadow(0 0 12px rgba(192, 132, 252, 0.7))' }}
  >
    <defs>
      <linearGradient id="pieGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="var(--color-secondary)" />
        <stop offset="100%" stopColor="var(--color-primary)" />
      </linearGradient>
    </defs>
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" fill="var(--color-secondary-glow)" />
  </svg>
);

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunch }) => {
  return (
    <div className="landing-container">
      <style>{`
        .landing-container {
          width: 100%;
          min-height: 100vh;
          background-color: var(--bg-base);
          background-image: 
            radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.12) 0px, transparent 50%),
            radial-gradient(at 100% 0%, rgba(192, 132, 252, 0.12) 0px, transparent 50%),
            radial-gradient(at 50% 100%, rgba(52, 211, 153, 0.05) 0px, transparent 50%);
          color: var(--text-main);
          font-family: var(--font-sans);
          overflow-y: auto;
          padding-bottom: 80px;
        }

        .landing-header {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 24px 20px;
          display: flex;
          justify-content: space-between;
          alignItems: center;
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
        }

        .landing-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
        }

        .landing-logo-text {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.02em;
          background: linear-gradient(135deg, #fff 40%, var(--color-primary) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .landing-logo-tag {
          font-size: 11px;
          color: var(--color-secondary);
          background: var(--color-secondary-glow);
          border: 1px solid rgba(192, 132, 252, 0.3);
          padding: 2px 8px;
          border-radius: 20px;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .hero-section {
          max-width: 900px;
          margin: 80px auto 60px auto;
          text-align: center;
          padding: 0 20px;
        }

        .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(129, 140, 248, 0.06);
          border: 1px solid rgba(129, 140, 248, 0.2);
          padding: 6px 14px;
          border-radius: 30px;
          font-size: 13px;
          color: var(--color-primary);
          font-weight: 600;
          margin-bottom: 24px;
          letter-spacing: 0.02em;
        }

        .hero-title {
          font-size: 64px;
          line-height: 1.1;
          margin-bottom: 24px;
          background: linear-gradient(135deg, #ffffff 30%, #a5b4fc 70%, var(--color-secondary) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          font-family: var(--font-display);
          font-weight: 700;
          letter-spacing: -0.03em;
        }

        .hero-description {
          font-size: 18px;
          color: var(--text-muted);
          line-height: 1.6;
          margin-bottom: 40px;
          max-width: 720px;
          margin-left: auto;
          margin-right: auto;
        }

        .cta-group {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
        }

        .btn-launch {
          padding: 16px 36px;
          font-size: 16px;
          font-weight: 700;
          border-radius: 12px;
          background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
          border: none;
          color: #fff;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          box-shadow: 0 8px 30px rgba(129, 140, 248, 0.4);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .btn-launch:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 40px rgba(192, 132, 252, 0.5);
          filter: brightness(1.1);
        }

        .features-grid {
          max-width: 1200px;
          margin: 60px auto 0 auto;
          padding: 0 20px;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
        }

        @media (max-width: 900px) {
          .features-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .hero-title {
            font-size: 44px;
          }
        }

        @media (max-width: 600px) {
          .features-grid {
            grid-template-columns: 1fr;
          }
          .hero-title {
            font-size: 36px;
          }
          .cta-group {
            flex-direction: column;
            width: 100%;
          }
          .btn-launch {
            width: 100%;
            justify-content: center;
          }
        }

        .feature-card {
          padding: 28px;
          background: rgba(13, 20, 38, 0.35);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid var(--border-glow);
          border-radius: 16px;
          transition: all 0.3s;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .feature-card:hover {
          border-color: var(--border-glow-hover);
          transform: translateY(-4px);
          background: rgba(13, 20, 38, 0.5);
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }

        .feature-icon-wrapper {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justifyContent: center;
          background: var(--color-primary-glow);
          border: 1px solid rgba(129, 140, 248, 0.2);
          color: var(--color-primary);
        }

        .feature-card:nth-child(2n) .feature-icon-wrapper {
          background: var(--color-secondary-glow);
          border-color: rgba(192, 132, 252, 0.2);
          color: var(--color-secondary);
        }

        .feature-title {
          font-size: 18px;
          font-weight: 700;
          color: #fff;
        }

        .feature-desc {
          font-size: 13.5px;
          color: var(--text-muted);
          line-height: 1.5;
        }

        .onboarding-workflow {
          max-width: 1000px;
          margin: 100px auto 40px auto;
          background: rgba(22, 33, 62, 0.25);
          border: 1px solid rgba(255, 255, 255, 0.03);
          border-radius: 24px;
          padding: 40px;
          text-align: center;
        }

        .workflow-title {
          font-size: 24px;
          margin-bottom: 12px;
          color: #fff;
        }

        .workflow-desc {
          font-size: 14px;
          color: var(--text-muted);
          margin-bottom: 40px;
        }

        .steps-container {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        @media (max-width: 768px) {
          .steps-container {
            flex-direction: column;
            gap: 32px;
          }
          .step-arrow {
            transform: rotate(90deg);
          }
        }

        .step-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .step-number {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--color-primary-glow);
          border: 1px solid var(--color-primary);
          color: var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 14px;
        }

        .step-text {
          font-size: 13.5px;
          color: var(--text-main);
          font-weight: 600;
        }

        .step-subtext {
          font-size: 11px;
          color: var(--text-muted);
          max-width: 180px;
        }

        .step-arrow {
          color: var(--text-dim);
        }
      `}</style>

      {/* HEADER */}
      <header className="landing-header">
        <div className="landing-logo">
          <PieLogo size={36} />
          <span className="landing-logo-text">Deepbook P.I.E.</span>
          <span className="landing-logo-tag">Predict Engine</span>
        </div>
        <div>
          <button onClick={onLaunch} className="btn-launch" style={{ padding: '8px 20px', fontSize: '13px', boxShadow: 'none' }}>
            Launch App
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <main className="hero-section">
        <div className="hero-badge">
          <PieLogo size={16} />
          <span>DeepBook v3 Option Trading Agent</span>
        </div>
        <h1 className="hero-title">
          Want a piece of the P.I.E.?
        </h1>
        <p className="hero-description">
          The **Predict Intent Engine (P.I.E.)** is a premium AI-driven interface for DeepBook Predict. Simply dictate or type your trading intents in plain English, and watch our compiler construct safe, optimized Sui Programmable Transaction Blocks instantly.
        </p>
        <div className="cta-group">
          <button onClick={onLaunch} className="btn-launch">
            Launch Intent Engine <Play size={16} fill="#fff" />
          </button>
        </div>
      </main>

      {/* FEATURES GRID */}
      <section className="features-grid">
        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <Mic size={20} />
          </div>
          <h3 className="feature-title">Voice Note Dictation</h3>
          <p className="feature-desc">
            Skip the keyboard entirely. Hit the microphone button, dictate your option bet or LP supply in plain English, and the engine transcribes it on-the-fly.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <MessageSquare size={20} />
          </div>
          <h3 className="feature-title">Gemini AI Parser</h3>
          <p className="feature-desc">
            Powered by Google's Gemini 2.5 Flash. Translates colloquial language into structured option parameters, with an intelligent local Levenshtein autocorrect editor fallback.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <Shield size={20} />
          </div>
          <h3 className="feature-title">Guardian Layer Protection</h3>
          <p className="feature-desc">
            Dry-runs transactions on-chain before signing. Captures stale oracles and strike price bounds (1%-99%), and dynamically suggests valid market orders.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <Droplet size={20} />
          </div>
          <h3 className="feature-title">LP Vault Pools</h3>
          <p className="feature-desc">
            Supply USDC liquidity to underwrite options contracts. Earn yields from option mint fees and trader losses in a simple, one-click supplying interface.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <Settings size={20} />
          </div>
          <h3 className="feature-title">Slippage & Gas Caps</h3>
          <p className="feature-desc">
            Configure slippage parameters (0.5%, 1.0%, 2.0%) and max gas fee limits directly to shelter your trades from network volatility or price spikes.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <Play size={20} />
          </div>
          <h3 className="feature-title">Demo Sandbox Mode</h3>
          <p className="feature-desc">
            Enables instant simulated sandbox evaluations. Run mock transactions, mock PredictManager setups, and populate portfolio positions without any wallet requirements.
          </p>
        </div>
      </section>

      {/* WORKFLOW WORK */}
      <section className="onboarding-workflow">
        <h3 className="workflow-title">Frictionless Conversational Trading</h3>
        <p className="workflow-desc">Four atomic steps from user thought to verified on-chain execution</p>
        
        <div className="steps-container">
          <div className="step-item">
            <div className="step-number">1</div>
            <span className="step-text">Dictate Intent</span>
            <span className="step-subtext">Talk or type a command in plain English</span>
          </div>
          
          <div className="step-arrow">
            <ArrowRight size={20} />
          </div>

          <div className="step-item">
            <div className="step-number">2</div>
            <span className="step-text">PTB Compilation</span>
            <span className="step-subtext">AI compiles commands into Sui moves</span>
          </div>

          <div className="step-arrow">
            <ArrowRight size={20} />
          </div>

          <div className="step-item">
            <div className="step-number">3</div>
            <span className="step-text">Guardian Audit</span>
            <span className="step-subtext">Checks risk parameters and dry-runs on-chain</span>
          </div>

          <div className="step-arrow">
            <ArrowRight size={20} />
          </div>

          <div className="step-item">
            <div className="step-number">4</div>
            <span className="step-text">Sign & Trade</span>
            <span className="step-subtext">Wallet execution completes in one single block</span>
          </div>
        </div>
      </section>
    </div>
  );
};
