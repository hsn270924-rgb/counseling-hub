// Brand logo. Swap the file in /public (and the path below) when the
// cropped version is ready; the component just renders it at a given height.
const SRC = "/counseling-hub-new.png";

export const Logo = ({ size = 40, className = "" }) => (
  <img
    src={SRC}
    alt="Counseling Hub"
    style={{ height: size, width: "auto" }}
    className={`block shrink-0 ${className}`}
  />
);

export default Logo;
