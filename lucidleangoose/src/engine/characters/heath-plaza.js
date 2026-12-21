// Storage layout in vec4s. Shared by the locomotion and steering passes
// and their test readbacks. Keep the four camera vectors first.
export const pedestrians=12
export const capacity=pedestrians+4
export const plaza={people:4,paths:4+capacity,social:4+2*capacity,
  activity:4+3*capacity,jobs:4+4*capacity,time:4+5*capacity,
  orders:5+5*capacity,event:7+5*capacity,report:8+5*capacity,
  agendas:8+6*capacity,access:8+7*capacity,strip:9+7*capacity,flight:10+7*capacity,size:11+7*capacity}
