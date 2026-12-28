import dotenv from "dotenv";
import arcjet, { shield, detectBot, slidingWindow } from "@arcjet/node";

dotenv.config();

if(!process.env.ARCJET_KEY){
    throw new Error("ARCJET_KEY is required.");
}

const aj = arcjet({
    key: process.env.ARCJET_KEY,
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