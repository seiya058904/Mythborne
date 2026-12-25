/** Pins measured on 360 px paintings. The arm layer is a 180 px square
 * inset from the right edge. Both the atlas cutter and the actor read this. */
export const strikeJoints = [
  // elbow, fist, top of forearm tile
  [264,151,315,134, 43], // Sun Wukong
  [257,111,318, 70,  0], // Pangu
  [247, 98,318, 58,  0], // Pangu, awakened
  [264, 97,318, 69,  0], // Xingtian
  [263,134,325,115, 29], // Yang Jian
  [256,141,319,122, 38], // Ao Bing
  [263,148,319,129, 41], // White bull
  [258,151,318,131, 44], // Demon king
  [284,134,329,120, 38], // Zhu Bajie
  [281,135,332,126, 37], // Nezha
  [278,123,332,116, 27], // Hou Yi, draw
  [278,123,332,116, 27], // Hou Yi, loose
  [256,148,317,131, 39], // Victorious Buddha
  [257,140,320,122, 32], // Xingtian, spirit flame
  [263,150,324,135, 45], // Erlang, celestial armour
  [263,142,323,119, 34], // Ao Bing, blue hair
  [275,149,324,145, 51], // Black bull
  [270,130,325,126, 36], // Zhu Bajie, pilgrim
  [270,145,330,139, 48], // Nezha, lotus
  [274,140,328,136, 44], // Yaksha
  [291,150,338,145, 54], // Sun crown, draw
  [291,150,338,145, 54], // Sun crown, loose
  [291,147,337,142, 53], // Fire general
  [287,149,337,142, 53], // Palace guard
] as const;
