import { readdirSync, writeFileSync } from "node:fs";
const assets = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== "sw.js")
    .map((f) => "/" + (f.parentPath === "dist" ? "" : "assets/") + f.name),
];
writeFileSync(
  "dist/sw.js",
  `
const version='wai-'+${Date.now()},assets=${JSON.stringify(assets)}
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wai-')&&k!==version).map(k=>caches.delete(k)))))
self.onpush=e=>e.waitUntil(self.registration.showNotification("WAi RUN",{body:"Votre rappel WAi RUN",icon:"/192.png"}))
self.onnotificationclick=e=>{e.notification.close();e.waitUntil(self.clients.openWindow("/"))}
self.onfetch=e=>{
const url=new URL(e.request.url)
if(e.request.mode==="navigate"&&e.request.method==="GET"&&url.pathname==="/"){e.respondWith(fetch(e.request).catch(()=>caches.match("/")));return}
if(url.origin===location.origin&&assets.includes(url.pathname)&&e.request.method==='GET')e.respondWith(caches.open(version).then(async c=>await c.match(url.pathname)||fetch(e.request)))
}`,
);
