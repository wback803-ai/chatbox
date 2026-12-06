import assert from "node:assert/strict";
import { scorePrePublish, scorePostPublish, YITF_PLATFORMS } from "./virality-score.mjs";

assert.deepEqual(YITF_PLATFORMS, ["youtube","instagram","tiktok","facebook"]);
const pre=scorePrePublish({audienceFit:5,hookClarity:5,demandTimeliness:5,nativePackaging:5,retentionPayoff:5,shareSaveValue:5,productionReadiness:5});
assert.equal(pre.score,100);
assert.equal(pre.coverage,100);
assert.equal(scorePrePublish({}).score,null);
assert.throws(()=>scorePrePublish({hookClarity:8}),RangeError);

const yt=scorePostPublish({viewsVelocity:{value:200,baseline:100},retention:{value:100,baseline:100}},"youtubeLongForm");
assert.equal(yt.score,75);
assert.equal(yt.coverage,40);
assert.equal(yt.provisional,true);
const tt=scorePostPublish({retention:{value:200,baseline:100},completionRate:{value:100,baseline:100}},"tiktokVideo");
assert.equal(tt.score,87.5);
assert.equal(tt.coverage,45);
assert.throws(()=>scorePostPublish({},"unknownFormat"),RangeError);
assert.throws(()=>scorePostPublish({retention:{value:1,baseline:0}},"youtubeLongForm"),TypeError);

console.log("YITF virality score tests: PASS");
