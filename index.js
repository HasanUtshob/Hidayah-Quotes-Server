const express = require("express");
const cors = require("cors");
require("dotenv").config();
const app = express();
const admin = require("firebase-admin");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

const port = process.env.PORT || 5001;

// Middleware
app.use(express.json());
app.use(cors());

// Firebase Admin Configuration with Error Handling
let firebaseInitialized = false;

try {
  // Check if FB_SERVICE environment variable exists
  if (!process.env.FB_SERVICE) {
    console.warn(
      "⚠️  FB_SERVICE environment variable not found. Firebase features will be disabled."
    );
  } else {
    // Decode and parse Firebase service account
    const decoded = Buffer.from(process.env.FB_SERVICE, "base64").toString(
      "utf8"
    );
    const serviceAccount = JSON.parse(decoded);

    // Initialize Firebase Admin
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    firebaseInitialized = true;
    console.log("✅ Firebase Admin initialized successfully");
  }
} catch (error) {
  console.error("❌ Error initializing Firebase Admin:", error.message);
  console.warn(
    "⚠️  Firebase features will be disabled. Please check your FB_SERVICE environment variable."
  );
  console.warn(
    "💡 Make sure the FB_SERVICE contains valid base64-encoded JSON for Firebase service account."
  );
}

// MongoDB Configuration
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.gi7ojox.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Firebase Token Verification Middleware
const verifyFBToken = async (req, res, next) => {
  if (!firebaseInitialized) {
    return res
      .status(503)
      .send({ message: "Firebase authentication is not available" });
  }

  const authHeader = req.headers?.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decode = await admin.auth().verifyIdToken(token);
    req.decode = decode;
    next();
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }
};

// Database Collections
let usersCollection;
let QuotesCollection;

// Basic route
app.get("/", (req, res) => {
  res.send("Hidayah Quotes API is running successfully!");
});

// Health check route
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    firebase: firebaseInitialized ? "Connected" : "Disabled",
    mongodb: client.topology?.isConnected() ? "Connected" : "Disconnected",
    timestamp: new Date().toISOString(),
  });
});

// User Routes
app.post("/users", async (req, res) => {
  const user = req.body;

  try {
    // Check if user already exists by email or uid
    const existingUser = await usersCollection.findOne({
      $or: [{ email: user.email }, { uid: user.uid }],
    });

    if (existingUser) {
      // User already exists, update their information
      const updateResult = await usersCollection.updateOne(
        { uid: user.uid },
        {
          $set: {
            name: user.name,
            photoURL: user.photoURL,
            email: user.email,
            updatedAt: new Date().toISOString(),
          },
        }
      );

      if (updateResult.modifiedCount > 0) {
        const updatedUser = await usersCollection.findOne({ uid: user.uid });
        res.send({
          acknowledged: true,
          message: "User updated successfully",
          user: updatedUser,
        });
      } else {
        res.send({
          acknowledged: true,
          message: "User already exists with same information",
          user: existingUser,
        });
      }
    } else {
      // Create new user
      const newUser = {
        ...user,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        role: "user", // Default role
      };

      const result = await usersCollection.insertOne(newUser);
      res.send({
        acknowledged: true,
        insertedId: result.insertedId,
        message: "User created successfully",
        user: newUser,
      });
    }
  } catch (error) {
    console.error("Error creating/updating user:", error);
    res.status(500).send({
      error: "Failed to create/update user. Please try again.",
    });
  }
});

app.get("/users/:uid", verifyFBToken, async (req, res) => {
  try {
    const { uid } = req.params;
    const user = await usersCollection.findOne({ uid });

    if (!user) {
      return res.status(404).send({ error: "User not found" });
    }

    res.send(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).send({ error: "Failed to fetch user data" });
  }
});

// Quote Routes
app.get("/quotes", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 0;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    let query = { status: "approved", isApproved: true };

    const quotesQuery = QuotesCollection.find(query).sort({ createdAt: -1 });

    if (limit > 0) {
      quotesQuery.skip(skip).limit(limit);
    }

    const quotes = await quotesQuery.toArray();
    const totalQuotes = await QuotesCollection.countDocuments(query);

    res.send({
      quotes,
      totalQuotes,
      currentPage: page,
      totalPages: limit > 0 ? Math.ceil(totalQuotes / limit) : 1,
    });
  } catch (error) {
    console.error("Error fetching quotes:", error);
    res.status(500).send({ error: "Failed to fetch quotes" });
  }
});

app.post("/quotes", verifyFBToken, async (req, res) => {
  try {
    const quote = req.body;
    const newQuote = {
      ...quote,
      authorUid: req.decode.uid,
      status: "pending",
      isApproved: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const result = await QuotesCollection.insertOne(newQuote);
    res.send({
      acknowledged: true,
      insertedId: result.insertedId,
      message: "Quote submitted for review",
    });
  } catch (error) {
    console.error("Error creating quote:", error);
    res.status(500).send({
      error: "Failed to create quote. Please try again.",
    });
  }
});

app.get("/quotes/user/:uid", verifyFBToken, async (req, res) => {
  try {
    const { uid } = req.params;
    const quotes = await QuotesCollection.find({ authorUid: uid })
      .sort({ createdAt: -1 })
      .toArray();

    res.send(quotes);
  } catch (error) {
    console.error("Error fetching user quotes:", error);
    res.status(500).send({ error: "Failed to fetch user quotes" });
  }
});

app.put("/quotes/:id", verifyFBToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userUid = req.decode.uid;

    // First, check if the quote exists and belongs to the user
    const existingQuote = await QuotesCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!existingQuote) {
      return res.status(404).send({ error: "Quote not found" });
    }

    // Check if the user owns this quote OR is an admin
    const requestingUser = await usersCollection.findOne({ uid: userUid });
    const isOwner = existingQuote.authorUid === userUid;
    const isAdmin = requestingUser?.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).send({
        error: "You can only update your own quotes or you must be an admin",
      });
    }

    // Prepare update data - preserve important metadata
    const updatedQuote = {
      text: updateData.text,
      source: updateData.source,
      sourceType: updateData.sourceType,
      category: updateData.category,
      tags: updateData.tags,
      // Reset approval status when quote is edited
      status: "pending",
      isApproved: false,
      updatedAt: new Date().toISOString(),
    };

    // Update the quote
    const result = await QuotesCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: updatedQuote,
        $unset: { approvedAt: "" },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ error: "Quote not found" });
    }

    // Fetch and return the updated quote
    const updated = await QuotesCollection.findOne({ _id: new ObjectId(id) });

    res.send({
      acknowledged: true,
      modifiedCount: result.modifiedCount,
      message: "Quote updated successfully. It will be reviewed again.",
      quote: updated,
    });
  } catch (error) {
    console.error("Error updating quote:", error);
    res.status(500).send({
      error: "Failed to update quote. Please try again.",
    });
  }
});

app.delete("/quotes/:id", verifyFBToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await QuotesCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({ error: "Quote not found" });
    }

    res.send({
      acknowledged: true,
      deletedCount: result.deletedCount,
      message: "Quote deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting quote:", error);
    res.status(500).send({
      error: "Failed to delete quote. Please try again.",
    });
  }
});

// Admin Routes
app.get("/quotes/pending", verifyFBToken, async (req, res) => {
  try {
    const quotes = await QuotesCollection.find({
      status: "pending",
      isApproved: false,
    })
      .sort({ createdAt: -1 })
      .toArray();

    res.send(quotes);
  } catch (error) {
    console.error("Error fetching pending quotes:", error);
    res.status(500).send({ error: "Failed to fetch pending quotes" });
  }
});

app.patch("/quotes/:id/approve", verifyFBToken, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await QuotesCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: "approved",
          isApproved: true,
          approvedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ error: "Quote not found" });
    }

    res.send({
      acknowledged: true,
      modifiedCount: result.modifiedCount,
      message: "Quote approved successfully",
    });
  } catch (error) {
    console.error("Error approving quote:", error);
    res.status(500).send({
      error: "Failed to approve quote. Please try again.",
    });
  }
});

// Database Connection and Server Startup
async function connectToDatabase() {
  try {
    // await client.connect();

    // Initialize collections
    usersCollection = client.db("HidayahQuotes").collection("users");
    QuotesCollection = client.db("HidayahQuotes").collection("Quotes");

    // Test the connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("✅ Successfully connected to MongoDB!");

    return true;
  } catch (error) {
    console.error("❌ Database connection error:", error);
    return false;
  }
}

// Start the server
async function startServer() {
  console.log("🚀 Starting Hidayah Quotes Backend Server...");

  // Connect to database
  const dbConnected = await connectToDatabase();

  if (!dbConnected) {
    console.error("❌ Failed to connect to database. Server will not start.");
    process.exit(1);
  }

  // Start the Express server
  app.listen(port, () => {
    console.log(`✅ Hidayah Quotes API is running on port ${port}`);
    console.log(`🌐 Server URL: http://localhost:${port}`);
    console.log(`🔥 Firebase: ${firebaseInitialized ? "Enabled" : "Disabled"}`);
    console.log(`📊 MongoDB: Connected`);
  });
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down server...");
  await client.close();
  process.exit(0);
});

// Start the application
startServer().catch(console.error);
