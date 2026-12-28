// what is behind the doors: name, line, place in the picture (x, y, width, height), color of its room. the first twelve are the letters of my name, in this order
import GH from '../data/github.json'
export const AW = 2048, AH = 3496
export const TALL = [
  ["IAESTE", "I lead LC Koper, a team of 10 volunteers.", [1536, 0, 256, 1024]],
  ["Quantum computing", "Where my interest is moving.", [0, 0, 512, 1024]],
  ["Infinity", "An 8 that lay down. Founding engineer at 8x.", [1792, 0, 256, 1024]],
  ["Java", "I searched 5 million Ethereum wallets for wash trading. 229 seconds down to 64.", [512, 0, 512, 1024]],
  ["Agents", "I build them with the Claude API and MCP servers.", [1024, 0, 512, 1024]],
  ["Commits", GH.total.toLocaleString("en-US") + " contributions on GitHub in the last year.", [0, 1024, 256, 512]],
  ["Handball", "Seven seasons at RK Mladost, four years on the youth national team.", [256, 1024, 256, 512]],
  ["Computer science", "Final year at the University of Primorska.", [768, 1024, 256, 512]],
  ["Hackathons", "Four hackathons, two awards.", [1024, 1024, 256, 512]],
  ["Leading", "A technical team of 5 at GDG on Campus Primorska.", [1792, 1024, 256, 512]],
  ["Erasmus+", "One semester in Valencia, next to a full time job.", [1280, 1024, 256, 512]],
  ["Visibility", "Our model tells divers how clear the sea will be. Second place, FAMNIT Hackathon.", [1536, 1024, 256, 512]]
]
// the letters open by themselves in this order, one story after the other: quantum first
export const TOUR = [1, 6, 4, 11, 0, 8, 3, 10, 2, 9, 5, 7]
export const SMALL = [
  ["Still loading", "He only wants to finish his coffee.", [0, 1536, 340, 340], "burg"],
  ["Escrow payouts", "The money waits until the work is done. Karma.", [340, 1536, 340, 340], "burg"],
  ["Found him", "He never follows the others.", [680, 1536, 340, 340], "peach"],
  ["Browser agents", "They read job boards and see who is hiring. 8x.", [1020, 1536, 340, 340], "peach"],
  ["An email", "Mine is at the bottom of the page.", [1360, 1536, 340, 340], "blue"],
  ["Shipped", "Karma, from an empty repo to 6,500+ users.", [1700, 1536, 340, 340], "navy"],
  ["SendWise AI", "Reads your website once and remembers it.", [0, 1876, 340, 340], "peach"],
  ["No way out", "Keep opening.", [340, 1876, 340, 340], "cream"],
  ["AI Detective", "Watches the footage, then asks questions.", [680, 1876, 340, 340], "yellow"],
  ["NASA Space Apps", "Most Local Impact, Valencia.", [1020, 1876, 340, 340], "navy"],
  ["Two sixes", "I still test everything.", [1360, 1876, 340, 340], "burg"],
  ["Open source", "My branches are in Pane and Craft Anything.", [1700, 1876, 340, 340], "sky"],
  ["Port app", "Berths, queues and arrivals. GDG Hackathon 2025.", [0, 2216, 340, 340], "peach"],
  ["Final year", "Computer science, until June 2027.", [340, 2216, 340, 340], "burg"],
  ["StudentHub", "Points students to the events on their campus.", [680, 2216, 340, 340], "teal"],
  ["Student council", "Second year in a row.", [1020, 2216, 340, 340], "blue"],
  ["Tutor", "University of Primorska, since 2025.", [1360, 2216, 340, 340], "blue"],
  ["Five languages", "Macedonian, Serbian, Slovene, English and some Spanish.", [1700, 2216, 340, 340], "cream"],
  ["Bogdanci", "My home town. The first wind park of the country stands there.", [0, 2556, 340, 340], "sky"],
  ["Clients and users", "I talk to them myself.", [340, 2556, 340, 340], "cream"],
  ["A bug", "I do my own QA.", [1020, 2556, 340, 340], "sky"]
]
export const WORDS = [
  ["Agent loops", "Plan, act, check, repeat. I build with many agents at the same time.", [0, 2896, 400, 200], "burg"],
  ["Context engineering", "I write the skills and rules my agents work with.", [400, 2896, 400, 200], "navy"],
  ["Neural networks", "Five of them decide together where the water is. NASA Space Apps.", [800, 2896, 400, 200], "navy"],
  ["Computer vision", "Water in radar images from space, objects on a camera in a room.", [1200, 2896, 400, 200], "teal"],
  ["Quantum", "What I want to work on next.", [1600, 2896, 400, 200], "navy"],
  ["PyTorch", "My radar models are built and trained in it.", [0, 3096, 400, 200], "cream"],
  ["U-Net", "Finds water in NASA radar images, pixel by pixel.", [400, 3096, 400, 200], "blue"],
  ["OpenCV", "Prepares the camera and depth pictures in AI Detective.", [800, 3096, 400, 200], "navy"],
  ["YOLO", "Finds objects in the room and how far away they are. AI Detective.", [1200, 3096, 400, 200], "navy"],
  ["CLIP", "We trained it to rate how clear the water is on a photo. It rated 1,916.", [1600, 3096, 400, 200], "peach"],
  ["XGBoost", "Forecasts how clear the sea will be. Second place, FAMNIT Hackathon.", [0, 3296, 400, 200], "burg"],
  ["Transformers", "One of them picks the berth for every ship. Port app, GDG Hackathon.", [400, 3296, 400, 200], "burg"],
  ["RAG", "SendWise AI answers from your own website.", [800, 3296, 400, 200], "teal"],
  ["MCP", "I built the MCP server of Karma.", [1200, 3296, 400, 200], "blue"]
]
