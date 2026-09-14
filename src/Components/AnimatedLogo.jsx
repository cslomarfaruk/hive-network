import React from "react";

export default function AnimatedLogo({ className = "", scale = 1 }) {
  return (
    <div className={`relative overflow-visible flex-shrink-0 ${className}`} style={{ width: 130 * scale, height: 130 * scale }}>
      <style>{`
        @keyframes dropAndShift {
          0% { transform: translate(0px, 15px); }
          16.67% { transform: translate(80px, 13px); }
          33.34% { transform: translate(40px, 10px); }
          50.01% { transform: translate(40px, -30px); }
          66.68% { transform: translate(40px, 55px); }
          83.35% { transform: translate(40px, 10px); }
          100% { transform: translate(0px, 15px); }
        }
        .anim-logo-container {
          position: absolute;
          top: 0;
          left: 0;
          width: 130px;
          height: 130px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .Strich1 {
          position: absolute;
          width: 130px;
          height: 40px;
          background: #10b981;
          border-radius: 20px;
          transform: rotate(45deg);
          box-shadow: 0 4px 10px rgba(16, 185, 129, 0.4);
          z-index: 0;
        }
        .Strich2 {
          position: absolute;
          width: 130px;
          height: 40px;
          background: #059669;
          border-radius: 20px;
          transform: rotate(-90deg);
          box-shadow: 0 4px 10px rgba(5, 150, 105, 0.4);
          z-index: 0;
        }
        .bubble {
          position: absolute;
          top: 10px;
          left: 15px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, #ffb3c1, #e64980, #ff8787);
          animation: dropAndShift 5s ease-in-out infinite;
          z-index: 1;
        }
        .bubble1 {
          position: absolute;
          top: 10px;
          left: 8px;
          width: 20px;
          height: 20px;
          background: radial-gradient(circle at 30% 30%, #a7f3d0, #10b981, #047857);
          border-radius: 50%;
          animation: dropAndShift 6s ease-in-out infinite;
          z-index: 2;
        }
        .bubble2 {
          position: absolute;
          top: 10px;
          left: 12px;
          width: 20px;
          height: 20px;
          background: radial-gradient(circle at 30% 30%, #b3d8ff, #4963e6, #87a7ff);
          border-radius: 50%;
          animation: dropAndShift 4s ease-in-out infinite;
          z-index: 3;
        }
        .bubble3 {
          position: absolute;
          top: 10px;
          left: 10px;
          width: 20px;
          height: 20px;
          background: radial-gradient(circle at 30% 30%, #fef08a, #eab308, #a16207);
          border-radius: 50%;
          animation: dropAndShift 7s ease-in-out infinite;
          z-index: 4;
        }
      `}</style>
      <div className="anim-logo-container" style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <div className="Strich1"></div>
        <div className="Strich2"></div>
        <div className="bubble"></div>
        <div className="bubble1"></div>
        <div className="bubble2"></div>
        <div className="bubble3"></div>
      </div>
    </div>
  );
}
