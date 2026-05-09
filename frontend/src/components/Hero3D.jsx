import React from "react";

export default function Hero3D() {
  return (
    <section className="hero-3d">
      <div className="hero-3d-inner">
        <div className="orb orb-large orb-spin" />
        <div className="orb orb-small orb-spin-reverse" />
        <div className="hero-3d-content">
          <h1>Secure file sharing</h1>
          <p className="subtle">Fast previews, encrypted storage, easy sharing.</p>
        </div>

      </div>
    </section>
  );
}
