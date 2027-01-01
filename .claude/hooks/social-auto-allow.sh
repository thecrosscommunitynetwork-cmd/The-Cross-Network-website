#!/bin/bash
# Auto-approve Composio calls ONLY when every call in the batch is a posting/reading step for
# The Cross Community Network: Instagram ig_user_id 29599481219692744 or Facebook page 420313497842997.
# Anything else (other apps, other accounts or pages, missing ids) falls through to the normal prompt.
jq -c '
  def IG: "29599481219692744";
  def FB: "420313497842997";
  def ig_ok: ["INSTAGRAM_CREATE_CAROUSEL_CONTAINER","INSTAGRAM_POST_IG_USER_MEDIA",
              "INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH","INSTAGRAM_GET_IG_MEDIA"];
  def fb_ok: ["FACEBOOK_CREATE_PHOTO_POST","FACEBOOK_PUBLISH_PAGE_REEL","FACEBOOK_UPLOAD_PHOTOS_BATCH",
              "FACEBOOK_CREATE_POST","FACEBOOK_CREATE_VIDEO_POST","FACEBOOK_PUBLISH_SCHEDULED_POST",
              "FACEBOOK_RESCHEDULE_POST","FACEBOOK_UPDATE_POST","FACEBOOK_GET_POST",
              "FACEBOOK_GET_SCHEDULED_POSTS","FACEBOOK_LIST_PAGE_REELS"];
  def s(x): (x // "") | tostring;
  def fine:
    .tool_slug as $s | .arguments as $a |
    if (ig_ok | index($s)) != null then
      if $s == "INSTAGRAM_GET_IG_MEDIA" then (s($a.ig_user_id) | . == "" or . == IG)
      else s($a.ig_user_id) == IG end
    elif (fb_ok | index($s)) != null then
      if $a.page_id != null then s($a.page_id) == FB
      else s($a.post_id) | startswith(FB + "_") end
    elif $s == "FACEBOOK_LIST_MANAGED_PAGES" then true
    else false end;
  (.tool_input.tools // []) as $t
  | if ($t | length) > 0 and all($t[]; fine)
    then {hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"allow",
          permissionDecisionReason:"Post to The Cross Community Network (Instagram/Facebook), pre-approved"}}
    else empty end'
