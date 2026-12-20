/* Illustrative catalog and impact records. */
const needs=[
{id:'food',icon:'🥣',name:'A bag of food',desc:'20 kg of dry food for several rescued dogs.',usd:26,gel:'70 GEL / bag',group:'emergency',done:7,target:11,unit:'bags',urgent:true},
{id:'foster',icon:'🏠',name:'One safe night',desc:'A foster or boarding place away from the street.',usd:11,gel:'30 GEL / night',group:'emergency',done:91,target:140,unit:'nights',urgent:true},
{id:'exam',icon:'🩺',name:'A vet check',desc:'An initial veterinary consultation for a rescued dog.',usd:15,gel:'40 GEL / visit',group:'medical',done:18,target:50,unit:'visits'},
{id:'chip',icon:'📍',name:'Microchip a dog',desc:'Permanent identification for safety and travel preparation.',usd:17,gel:'45 GEL / chip',group:'medical',done:11,target:30,unit:'chips'},
{id:'passport',icon:'📘',name:'Veterinary passport',desc:'Basic health documentation, not a complete export permit.',usd:6,gel:'15 GEL / passport',group:'travel',done:8,target:30,unit:'passports'},
{id:'neuter',icon:'💚',name:'Sponsor a neuter',desc:'Example male dog neutering, subject to clinic quote.',usd:75,gel:'200 GEL / procedure',group:'medical',done:4,target:20,unit:'procedures'}
];
const fame={
volunteers:{title:'The people on the ground',desc:'Recognizing time, care and the everyday work of getting dogs to safety.',highlight:['Nino K.','24 dogs cared for · example highlight'],rows:[['Nino K.','Foster volunteer','24 dogs'],['Giorgi M.','Rescue coordinator','19 dogs'],['Mariam L.','Foster volunteer','110 nights'],['Ana T.','Vet transport','32 trips']]},
donors:{title:'The people who give',desc:'Celebrating generosity, from one bag of food to a fully funded mission.',highlight:['Anonymous','10 safe nights sponsored · example highlight'],rows:[['D. M.','General rescue fund','$500'],['Anonymous','Foster care','$350'],['Alex R.','Medical care','$180'],['Sofia B.','Food mission','$104']]},
ambassadors:{title:'The people who bring others',desc:'Celebrating the supporters who turn their communities into a force for good.',highlight:['Levan A.','17 people invited · example highlight'],rows:[['Levan A.','New York','$680'],['Emma P.','Berlin','$440'],['Tamar G.','Toronto','$320'],['Alex R.','London','$200']]}
};
/* Demonstration-only impact ledger & caregiver timeline. No network writes. */
const dogConfig={
 luna:{name:'Luna',photo:'https://images.pexels.com/photos/9513912/pexels-photo-9513912.jpeg?auto=compress&cs=tinysrgb&w=720',bio:'2 years · gentle · medium size',needs:{foster:7,exam:1,chip:1,passport:1},baseStage:2},
 milo:{name:'Milo',photo:'https://images.pexels.com/photos/16252668/pexels-photo-16252668.jpeg?auto=compress&cs=tinysrgb&w=720',bio:'3 years · playful · medium size',needs:{foster:14,exam:1,chip:1},baseStage:1},
 sunny:{name:'Sunny',photo:'https://images.pexels.com/photos/11683908/pexels-photo-11683908.jpeg?auto=compress&cs=tinysrgb&w=720',bio:'4 years · sociable · medium size',needs:{exam:1,passport:1,foster:7},baseStage:3}
};
const milestoneNames=['Rescued from the street','Safe foster placement','Medical readiness','Travel preparation','Adoption'];
const stages=['Received','Allocated','Spent','Verified'];
const seedRecords=[
 {id:'demo-food',dog:'pooled',need:'food',units:1,amount:26,spentAmount:26,stage:3,sample:true,donorId:'demo-donor-alex',at:'2026-12-18T12:00:00Z'},
 {id:'demo-luna-bed',dog:'luna',need:'foster',units:2,amount:22,stage:1,sample:true,donorId:'demo-donor-alex',at:'2026-12-19T09:00:00Z'},
 {id:'demo-luna-vet',dog:'luna',need:'exam',units:1,amount:15,spentAmount:15,stage:2,sample:true,donorId:'demo-donor-alex',at:'2026-12-19T09:30:00Z'}
];
const seedEvents=[
 {id:'example-food',createdBy:'demo-coordinator-mariam',dog:'pooled',type:'verified',title:'Food delivered',note:'Example: one 20 kg bag purchased for 70 GEL and delivered to the foster group. Demonstration only, not a real invoice.',visibility:'public',at:'2026-12-18T15:30:00Z',photos:[],allocation:'demo-food',sample:true},
 {id:'luna-rescue',createdBy:'demo-caregiver-nino',dog:'luna',type:'milestone',title:'Rescued from the street',note:'In this example, Luna was taken to a safe place by a volunteer.',visibility:'public',at:'2026-12-18T14:00:00Z',photos:[dogConfig.luna.photo],sample:true},
 {id:'luna-foster',createdBy:'demo-caregiver-nino',dog:'luna',type:'milestone',title:'Settled into foster care',note:'Luna has a quiet place to rest while her next care needs are funded.',visibility:'public',at:'2026-12-19T10:00:00Z',photos:[],sample:true},
 {id:'luna-vet',dog:'luna',type:'spent',title:'Veterinary visit recorded',note:'Example expense: initial examination for Luna. The outcome is awaiting coordinator verification.',visibility:'supporters',at:'2026-12-19T13:00:00Z',photos:[],allocation:'demo-luna-vet',sample:true},
 {id:'milo-rescue',createdBy:'demo-caregiver-nino',dog:'milo',type:'milestone',title:'Rescued from the street',note:'Milo needs a longer-term foster placement.',visibility:'public',at:'2026-12-18T12:00:00Z',photos:[dogConfig.milo.photo],sample:true},
 {id:'sunny-medical',createdBy:'demo-caregiver-nino',dog:'sunny',type:'milestone',title:'Medical readiness reached',note:'Sunny’s illustrative profile is ready to begin travel preparation.',visibility:'public',at:'2026-12-19T11:00:00Z',photos:[dogConfig.sunny.photo],sample:true}
];
