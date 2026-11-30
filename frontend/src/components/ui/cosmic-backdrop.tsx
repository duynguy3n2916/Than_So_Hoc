/** Nền vũ trụ: tinh vân đổi màu theo biến CSS của mục đang xem, sao lấp lánh và sao băng. */
export function CosmicBackdrop() {
  return <div className="cosmic-backdrop" aria-hidden="true">
    <div className="nebula n1" /><div className="nebula n2" /><div className="nebula n3" />
    <div className="stars stars-small" /><div className="stars stars-large" />
    <div className="shooting s1" /><div className="shooting s2" /><div className="shooting s3" />
  </div>;
}
