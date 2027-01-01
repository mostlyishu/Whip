import "../../styles/whip-orb.css";

function WhipOrb() {
  return (
    <div
      className="whip-orb-stage"
      aria-hidden="true"
    >
      {/* Ambient silver illumination */}

      <div className="whip-orb-halo" />

      {/* Signature orbital ring */}

      <div className="whip-orb-orbit">
        <span className="whip-orb-orbit-light" />
      </div>

      {/* Official Whip logo */}

      <div className="whip-orb-emblem">
        <img
          src="/brand/whip-glass-icon.webp"
          alt=""
          className="whip-orb-image"
          width={136}
          height={136}
          draggable={false}
        />
      </div>
    </div>
  );
}

export default WhipOrb;