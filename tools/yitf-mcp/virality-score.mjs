// YITF cross-platform score calculator. Platform-native metrics are supplied by callers.
export const YITF_PLATFORMS = Object.freeze(["youtube", "instagram", "tiktok", "facebook"]);
export const YITF_PRE_WEIGHTS = Object.freeze({
  audienceFit:20, hookClarity:20, demandTimeliness:15, nativePackaging:15,
  retentionPayoff:15, shareSaveValue:10, productionReadiness:5,
});

export const YITF_POST_WEIGHTS = Object.freeze({
  youtubeLongForm:{viewsVelocity:15, clickThroughRate:20, retention:25, watchTimeEfficiency:15, engagementRate:10, followerConversion:10, sharesSaves:5},
  youtubeShorts:{viewsVelocity:15, viewedRate:20, retention:25, watchTimeEfficiency:10, engagementRate:10, followerConversion:10, shares:10},
  instagramReels:{viewsVelocity:15, reachEfficiency:15, retention:25, engagementRate:10, followerConversion:10, shares:15, saves:10},
  tiktokVideo:{viewsVelocity:15, retention:30, completionRate:15, engagementRate:10, followerConversion:10, shares:15, saves:5},
  facebookReels:{viewsVelocity:15, reachEfficiency:15, retention:20, engagementRate:10, followerConversion:10, shares:20, saves:10},
});

export function scorePrePublish(ratings, weights = YITF_PRE_WEIGHTS) {
  return scoreRatings(ratings, weights, "pre-publish");
}
export function scorePostPublish(metrics, format) {
  const weights = YITF_POST_WEIGHTS[format];
  if (!weights) throw new RangeError("Unsupported format scorecard");
  if (!metrics || typeof metrics !== "object") throw new TypeError("metrics must be an object");
  let covered = 0, weighted = 0;
  const total = Object.values(weights).reduce((a,b)=>a+b,0);
  for (const [key, weight] of Object.entries(weights)) {
    const item = metrics[key];
    if (item == null) continue;
    if (typeof item !== "object" || !Number.isFinite(item.value) || !Number.isFinite(item.baseline) || item.value < 0 || item.baseline <= 0) {
      throw new TypeError(`${key} requires non-negative value and positive baseline`);
    }
    covered += weight;
    weighted += weight * Math.min(100, item.value / item.baseline * 50);
  }
  return finish(weighted, covered, total, "post-publish");
}
function scoreRatings(ratings, weights, kind) {
  if (!ratings || typeof ratings !== "object") throw new TypeError("ratings must be an object");
  const total = Object.values(weights).reduce((a,b)=>a+validWeight(b),0);
  let covered=0, weighted=0;
  for (const [key, weightRaw] of Object.entries(weights)) {
    const weight=validWeight(weightRaw), rating=ratings[key];
    if (rating == null) continue;
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) throw new RangeError(`${key} must be between 0 and 5`);
    covered += weight; weighted += weight * rating / 5;
  }
  return finish(weighted, covered, total, kind);
}
function validWeight(w) { if (!Number.isFinite(w)||w<0) throw new RangeError("weights must be non-negative"); return w; }
function finish(weighted, covered, total, kind) {
  const score=covered?Math.round(weighted/covered*10)/10:null;
  const coverage=total?Math.round(covered/total*100):0;
  const band=score===null?"insufficient-data":score>=85?"priority-test":score>=70?"strong-candidate":score>=55?"revise":"hold";
  return Object.freeze({kind,score,coverage,coveredWeight:covered,totalWeight:total,band,provisional:coverage<70});
}
