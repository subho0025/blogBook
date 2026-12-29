import { env } from "./env.js";
import arcjet, { shield, detectBot, slidingWindow } from "@arcjet/node";

const aj = arcjet({
    key: env.ARCJET_KEY,
    characteristics: ["ip.src"],
    rules: [
        shield({mode: "LIVE"}),
        detectBot({
            mode: "LIVE",
            allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"]
        })
    ]
});

function limit(max: number){
    return aj.withRule(
        slidingWindow({
            mode: "LIVE",
            characteristics: ["ip.src", "policy"],
            interval: "1m",
            max
        })
    );
}

export const securityClients = {
    read: limit(180),
    auth: limit(10),
    upload: limit(10),
    write: limit(90)
};