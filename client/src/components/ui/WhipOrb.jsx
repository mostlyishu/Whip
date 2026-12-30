import BrandMark from "./BrandMark";
import "../../styles/whip-orb.css";

function WhipOrb() {
  return (
    <div className="whip-orb-stage" aria-hidden="true">
      <div className="whip-orb-halo" />

      <div className="whip-orb-ring whip-orb-ring-back" />

      <div className="whip-orb-core">
        <div className="whip-orb-reflection" />

        <div className="whip-orb-logo">
          <BrandMark size={42} />
        </div>
      </div>

      <div className="whip-orb-ring whip-orb-ring-front">
        <span className="whip-orb-light" />
      </div>
    </div>
  );
}

export default WhipOrb;