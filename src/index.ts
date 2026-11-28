import express , { Request, Response }  from "express";
import cors from 'cors';
import { error } from "node:console";

// Initialize the express application
const app = express();
const PORT = 5000;

// Global middlewares
app.use(cors({origin: "http://localhost:3000"}));// Allow requests from your Next.js app
app.use(express.json());// Parse incoming JSON bodies (req.body)

// Typescript blueprint for a User's location record
interface UserLocation {
    userId: string;
    name: string;
    lat: number;
    lng: number;
    isGhostMode: boolean;
    expiredAt: number | null;// Unix timestamp in ms, or null for indefinite
    updatedAt: string;
}

// Temporary in-memory store (we will swap this for PostgreSQL + Redis next)
const locationsStore: Map<string, UserLocation> =new Map([
    [
        "f1",
        {
            userId: "f1",
            name: "Aarav",
            lat: 28.6358,
            lng: 77.2245,
            isGhostMode: false,
            expiredAt: null,
            updatedAt: new Date().toISOString(),
        },
    ],
    [
        "f2",
        {
            userId: "f2",
            name: "Priya",
            lat: 28.6262,
            lng: 77.2090,
            isGhostMode: false,
            expiredAt: null,
            updatedAt: new Date().toISOString(),
        },
    ],
]);

// Health Check Route (GET /api/health)
app.get("/api/health", (req: Request,res: Response) => {
    res.json({ status: 'ok', message: "Friend Map api is running"});
});

// Get All Visible Friends' Locations (GET /api/locations/friends)
app.get("/api/locations/friends", (req: Request, res: Response) =>{
    const currentUserId = (req.query.userId as string) || "me";
    const now = Date.now();

    const visibleFriends : UserLocation[] = [];

    locationsStore.forEach((record) => {
        //skip yourself
        if (record.userId === currentUserId) return;

        //skip friends with Ghost Mode enabled  
        if (record.isGhostMode) return;

        //skip friends whose location timer has expired
        if(record.expiredAt !== null && record.expiredAt < now) return;

        visibleFriends.push(record);
    });

    res.json({ friends: visibleFriends });
});

// Update my location  and privacy settings (POST /api/locations/me)
app.post("/api/locations/me", (req: Request, res: Response) => {
    const {userId, name, lat, lng, isGhostMode, durationMinutes } = req.body;

    // Validate required inputs
    if(!userId || typeof lat !== "number" || typeof lng !== "number") {
        res.status(400).json({error: "userId , lat, lng are required"});
        return;
    }

    // Calculate expiry timestamp if durationMinutes was provide (eg., 15 or 40 mins)
    const expiredAt = typeof durationMinutes === "number" && durationMinutes > 0 ? Date.now() + durationMinutes * 1000 * 60  : null;

    const updatedRecord: UserLocation = {
        userId,
        name: name || "Anonymous",
        lat,
        lng,
        isGhostMode: Boolean(isGhostMode),
        expiredAt,
        updatedAt: new Date().toISOString(),
    };

    locationsStore.set(userId, updatedRecord);

    res.status(200).json({
        message: "Location saved",
        location: updatedRecord,
    });
});

// Start listing HTTP requests
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});