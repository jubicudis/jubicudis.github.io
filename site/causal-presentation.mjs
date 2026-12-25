// The same subject persists throughout this continuation: the egg and its
// surroundings. These are narrative requirements, not a timer or another store.
export const PRINCIPLES=Object.freeze([
  Object.freeze({scene:'intact-lit',text:"Think about breakfast. If you want to eat the contents of an egg, you first have to open its shell. Before you do that, opening the egg is an available action. Eating its contents directly is not.",action:"Open the egg",next:1}),
  Object.freeze({scene:'open-lit',text:"Opening the shell establishes a new condition. Now the contents are accessible. You could cook the egg. That possibility depended on something happening first. Before the action, open and not open can both appear in our description of the possibilities. After the action, the established condition is one or the other. One and zero as possible outcomes is different from one or zero as the observed outcome.",action:"Turn off the light",next:2}),
  Object.freeze({scene:'open-dark',text:"The egg hasn't disappeared. But without visible light, your ability to see where it is in relation to you has changed. Another kind of sensing could still provide information. Notice the difference between the object existing and your ability to establish its location through light.",action:"Restore the light",next:3}),
  Object.freeze({scene:'open-lit',text:"A room without visible light is not the same thought experiment as a universe without any light. Relativity establishes a causal limit at the speed of light. Jubi is exploring a different perspective on that relationship, considering light as part of the conditions for movement. What you've just seen illustrates the dependence of visually guided action on information; it does not prove that physical motion ceases without radiation.",action:"Continue",next:4}),
  Object.freeze({scene:'open-lit',text:"These are examples of a shared relationship: one condition makes a subsequent possibility available. In Harry Potter, casting a spell makes a subsequent event possible within that story. In the Bible's creation account, light precedes the events that follow it. These stories are illustrations of prerequisite relationships, not physical evidence. TNOS is being designed to carry established conditions into its next computation, rather than assume that a required result already exists. The Workbench helps Jubi examine how those relationships work together.",action:null,next:null})
]);
export const POWER_SCREEN_RGB=Object.freeze([76,112,153]);
export const initialPrincipleScene=Object.freeze({requested:null,observed:null,generation:0,cue:null,delivery:null,text:null});
export function requestPrincipleScene(state,cue){
  const subject=PRINCIPLES[cue];if(!subject)throw new RangeError('Unrecognized narrative continuation');
  return Object.freeze({...state,requested:subject.scene,generation:state.generation+1,cue,delivery:'awaiting-observation',text:null});
}
export function admitPrincipleScene(state,proof){
  if(state.delivery!=='awaiting-observation'||proof?.type!=='principle-scene-observed'||
     proof.generation!==state.generation||proof.scene!==state.requested||
     proof.subject!=='breakfast-egg'||proof.drawn!==true||
     !Array.isArray(proof.pixel)||proof.pixel.length!==3||
     !proof.pixel.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||
     (state.requested==='open-dark'?proof.pixel.some(v=>v!==0):!(proof.pixel[0]>proof.pixel[1]&&proof.pixel[1]>proof.pixel[2])))return state;
  return Object.freeze({...state,observed:Object.freeze({...proof,pixel:Object.freeze([...proof.pixel])}),delivery:'preparing-speech'});
}
export function principleAction(state){
  const p=state.principleScene;
  return p.delivery==='spoken'&&p.observed?.generation===p.generation?PRINCIPLES[p.cue]?.action:null;
}
