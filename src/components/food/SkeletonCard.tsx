export function SkeletonCard() {
  return (
    <div className="brutal-card food-card" aria-hidden="true">
      <div className="skeleton-block" style={{ width: '100%', aspectRatio: '4 / 3', borderRadius: 0 }} />
      <div className="food-card-body">
        <div className="row-between">
          <div className="skeleton-block" style={{ width: '58%', height: 22 }} />
          <div className="skeleton-block" style={{ width: '24%', height: 22 }} />
        </div>
        <div className="skeleton-block" style={{ width: '38%', height: 20 }} />
        <div className="skeleton-block" style={{ width: '52%', height: 16 }} />
      </div>
    </div>
  );
}
