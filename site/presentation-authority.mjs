// One immutable presentation authority, owned exclusively by the live opening reducer.
// Qualification belongs to observed runtime events, not a separate controller or test harness.
// Subject identity, requested output and observed output are distinct.
import {VISITOR_NAME_SLOT} from './opening-script.mjs';
export const PUBLIC_PRODUCT_BOUNDS=Object.freeze(['native-tnos','workbench','mcp-server']);
const immutable=value=>Object.freeze(value);
const emptyEvidence=()=>immutable({audio:null,visual:null});
export const initialPresentationAuthority=immutable({
  subject:null,request:null,evidence:emptyEvidence(),established:null,
  generation:0
});
function admit(state,{id,product,sourceRef,description,owner}){
  if(typeof id!=='string'||!id.trim()||
    !(PUBLIC_PRODUCT_BOUNDS.includes(product)||(product===null&&owner==='website-presentation'))||
    typeof sourceRef!=='string'||!sourceRef.trim()||typeof description!=='string'||!description.trim())
    throw new TypeError('A subject requires its actual identity, owner, and approved source reference');
  if(state.request?.status==='requested')
    throw new Error('Cannot change subject with an unresolved presentation output request');
  return immutable({...state,subject:immutable({id,product,sourceRef,description,...(owner?{owner}:{})})});
}
function request(state,{caption,spokenText,visualId,requiresAudio=true,requiresVisual=true,reference=null}){
  if(!state.subject||typeof caption!=='string'||!caption.trim()||
    typeof spokenText!=='string'||!spokenText.trim()||
    typeof visualId!=='string'||!visualId.trim()||
    typeof requiresAudio!=='boolean'||typeof requiresVisual!=='boolean'||(!requiresAudio&&!requiresVisual))
    throw new TypeError('Admitted subject and explicit, attributed output content required');
  if(state.request?.status==='requested')
    throw new Error('Cannot replace an unresolved presentation output request');
  const token=state.generation+1;
  return immutable({...state,generation:token,evidence:emptyEvidence(),
    request:immutable({token,subjectId:state.subject.id,caption,spokenText,visualId,
      requiresAudio,requiresVisual,status:'requested',
      ...(reference?{reference:immutable({...reference})}:{})})});
}
function observe(state,{token,family,type,proof}){
  const req=state.request;
  if(!req||!(req.status==='requested'||(req.status==='qualified'&&type==='audio-completion-observed'&&req.reference))||token!==req.token||
     !['audio','visual'].includes(family)||typeof type!=='string'||
     !type.endsWith('-observed')||!proof||typeof proof!=='object'||!proof.source)
    return state;
  if(family==='audio'&&!req.requiresAudio||family==='visual'&&!req.requiresVisual)return state;
  if(family==='visual'&&!(type==='webgl-change-observed'&&proof.type===type&&
      proof.qualified===true&&Number.isInteger(proof.differentSamples)&&proof.differentSamples>=2))
    return state;
  if(family==='audio'){
    const ref=req.reference;
    if(ref){
      // Opening observations originate in accepted reducer events. A media
      // session, track and cue must all match; a different playing asset
      // or arbitrary pixel change cannot establish this paragraph.
      if(proof.type!==type||proof.speechToken!==ref.speechToken||
        proof.track!==ref.track||proof.cue!==ref.cue||
        !['observed-authored-audio','observed-generated-piper-audio','observed-generated-heart-audio'].includes(proof.source)||
        !((type==='audio-cue-observed'&&proof.playing===true)||
          (type==='audio-completion-observed'&&proof.ended===true)))return state;
    }else if(!(type==='audio-playback-observed'&&proof.type===type&&proof.playing===true&&
        ['browser-speech','authored-audio'].includes(proof.source)))return state;
  }
  const evidence=immutable({...state.evidence,[family]:immutable({type,proof:immutable({...proof})})});
  const ready=(!req.requiresAudio||evidence.audio)&&(!req.requiresVisual||evidence.visual);
  const qualified=ready?immutable({...req,status:'qualified'}):req;
  return immutable({...state,request:qualified,evidence,
    established:ready?immutable({subject:state.subject,request:qualified,evidence}):state.established});
}
function suspend(state,status='interrupted'){
  return state.request?.status==='requested'
    ?immutable({...state,request:immutable({...state.request,status})}):state;
}
// The existing approved Revision 2, not a new chapter sequence. Paragraphs
// which refer to the same subject retain one identity across their cues.
const subject=(id,description,product=null)=>immutable({
  id,description,product,sourceRef:'opening-script.mjs:Revision-2',
  ...(product===null?{owner:'website-presentation'}:{})
});
const violet=subject('violet','Violet, the represented interface');
const visitor=subject('visitor-identity','Visitor identity and acknowledgment');
const introduction=subject('public-introduction','Purpose of the public introduction');
const architecture=subject('native-tnos-architecture','The underlying TNOS architecture','native-tnos');
const experience=subject('intended-tnos-experience','The intended TNOS user experience','native-tnos');
const continuity=subject('presentation-continuity','The continuing presentation');
const subjects=immutable({
  'asking-name':immutable([violet,violet,introduction,visitor]),
  'after-name':immutable([visitor,architecture,architecture,continuity,
    subject('workbench','TNOS Workbench, the separate engineering environment','workbench'),
    subject('mcp-server','The separate MCP server','mcp-server'),
    subject('development-evidence','Distinction between intended and demonstrated development'),
    continuity,experience,experience,experience,experience,experience,experience,
    architecture,architecture,architecture])
});
function openingSubject(track,cue){
  if(cue==='visitor-name')return visitor;
  if(track==='principles')return immutable({id:'established-possibilities',description:'Established prerequisites and available relational information',product:'native-tnos',sourceRef:'causal-presentation.mjs:inventor-principles'});
  const found=subjects[track]?.[cue];
  if(!found)throw new RangeError('Approved opening subject is unavailable');
  return found;
}
function cueRequest(p,opening,cue,caption){
  const reference={speechToken:opening.speechToken,track:opening.track,cue};
  const old=p.request?.reference;
  if(old&&old.speechToken===reference.speechToken&&old.track===reference.track&&old.cue===reference.cue)
    return p;
  // The accepted opening reducer transition owns progression and cancellation.
  // It, not the renderer or a clock, retires the previous delivery request.
  p=suspend(p);
  p=admit(p,openingSubject(opening.track,cue));
  // Violet's existing rendered presence is independently qualified by the
  // opening reducer. There is no new visual mutation to pretend to observe.
  return request(p,{caption,spokenText:caption,visualId:'violet-presence',
    requiresAudio:true,requiresVisual:false,reference});
}
export function reconcileOpeningPresentation(previous,next,event,messageForCue){
  let p=previous.presentation||initialPresentationAuthority;
  if(!next.track)return p;
  if(next.track==='principles'&&!next.principleScene.text)return p;
  const cue=next.resumeCueIndex??next.cueIndex;
  if(next.speechToken!==previous.speechToken){
    p=cueRequest(p,next,cue,messageForCue(cue));
    return p;
  }
  if(['interrupted','failed','unavailable'].includes(next.speechStatus)&&
     next.speechStatus!==previous.speechStatus){
    // Evidence of a previously played cue remains historical. The request
    // itself no longer claims a currently qualified delivery.
    return p.request?immutable({...p,request:immutable({...p.request,status:next.speechStatus})}):p;
  }
  let observedCue,source,ended=false;
  if(event.type==='PRINCIPLE_SPEECH_STARTED'){
    observedCue=next.cueIndex;source=event.source;
  }else if(event.type==='PRINCIPLE_SPEECH_ENDED'){
    observedCue=next.cueIndex;ended=true;source=event.evidence.kind==='authored'?'observed-authored-audio':'observed-generated-piper-audio';
  }else if(event.type==='SPEECH_CUE_OBSERVED'){
    // Authored media cannot skip the approved generated-name seam.
    if(next.nameDecision==='provided'&&!next.nameAudioCompleted&&
      next.track===VISITOR_NAME_SLOT.track&&next.cueIndex>=VISITOR_NAME_SLOT.beforeCueIndex)return p;
    observedCue=next.cueIndex;source='observed-authored-audio';
  }else if(event.type==='LOCALIZED_CUE_OBSERVED'){
    observedCue=next.cueIndex;source='observed-generated-piper-audio';
  }else if(event.type==='NAME_AUDIO_STARTED'){
    observedCue='visitor-name';
    source=next.localizedTracks?'observed-generated-piper-audio':'observed-generated-heart-audio';
  }else if(event.type==='SPEECH_ENDED'){
    observedCue=next.cueIndex;ended=true;
    source=next.localizedTracks?'observed-generated-piper-audio':'observed-authored-audio';
  }else return p;
  if(next.renderStatus!=='observed'||!['speaking','completed'].includes(next.speechStatus))return p;
  p=cueRequest(p,next,observedCue,messageForCue(observedCue));
  if(p.request.status==='qualified'&&!ended)return p;
  const type=ended?'audio-completion-observed':'audio-cue-observed';
  return observe(p,{token:p.request.token,family:'audio',type,
    proof:{type,source,speechToken:next.speechToken,track:next.track,cue:observedCue,
      ...(ended?{ended:true}:{playing:true}),observedAt:Number.isFinite(event.at)?event.at:null}});
}
export function establishedOpeningCaption(state){
  const established=state.presentation?.established;
  if(!established||established.request.reference?.track!==state.track)return '';
  return established.request.caption;
}
