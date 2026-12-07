import { Router } from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import * as api from "../controllers/api.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, path.resolve("uploads")),
  filename: (_req, file, callback) => callback(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${path.extname(file.originalname).toLowerCase()}`)
});
const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = new Map([["image/jpeg", ".jpg"], ["image/png", ".png"], ["image/webp", ".webp"]]);
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(file.mimetype) || allowed.get(file.mimetype) !== extension) return callback(new Error("Upload a JPG, PNG, or WebP image (maximum 5 MB)."));
    return callback(null, true);
  }
});
const uploadOptional = (req, res, next) => imageUpload.single("image")(req, res, (error) => error ? res.status(400).json({ message: error.message }) : next());
const uploadStory = (req, res, next) => imageUpload.single("image")(req, res, (error) => error ? res.status(400).json({ message: error.message }) : next());

router.post("/auth/login", api.login);
router.post("/auth/register", api.register);
router.get("/auth/profile", authenticate, api.getProfile);
router.put("/auth/profile", authenticate, uploadOptional, api.updateProfile);
router.put("/auth/change-password", authenticate, api.changePassword);

router.get("/destinations", api.listDestinations);
router.get("/destinations/:id", api.getDestination);
router.post("/destinations", authenticate, authorize("admin"), uploadOptional, api.saveDestination);
router.put("/destinations/:id", authenticate, authorize("admin"), uploadOptional, api.saveDestination);
router.delete("/destinations/:id", authenticate, authorize("admin"), api.deleteDestination);

router.get("/packages", api.listPackages);
router.get("/packages/:id", api.getPackage);
router.post("/packages", authenticate, authorize("admin"), uploadOptional, api.savePackage);
router.put("/packages/:id", authenticate, authorize("admin"), uploadOptional, api.savePackage);
router.delete("/packages/:id", authenticate, authorize("admin"), api.deletePackage);

router.get("/bookings", authenticate, api.listBookings);
router.get("/bookings/:id", authenticate, api.getBooking);
router.post("/bookings", authenticate, authorize("passenger"), api.createBooking);
router.put("/bookings/:id/status", authenticate, authorize("admin"), api.updateBookingStatus);
router.put("/bookings/:id/cancel", authenticate, api.cancelBooking);

router.get("/tickets/verify/:token", api.verifyTicket);
router.get("/tickets", authenticate, api.listTickets);
router.get("/tickets/:id/pdf", authenticate, api.downloadTicket);
router.get("/tickets/:id", authenticate, api.getTicket);
router.get("/receipts", authenticate, api.listReceipts);
router.get("/receipts/:id/pdf", authenticate, api.downloadReceipt);
router.get("/receipts/:id", authenticate, api.getReceipt);
router.get("/payments", authenticate, api.listPayments);
router.post("/payments", authenticate, api.processPayment);

router.get("/passengers", authenticate, authorize("admin"), api.listPassengers);
router.post("/passengers", authenticate, authorize("admin"), api.register);
router.get("/passengers/:id", authenticate, authorize("admin"), api.getPassenger);
router.put("/passengers/:id", authenticate, authorize("admin"), api.updatePassenger);
router.delete("/passengers/:id", authenticate, authorize("admin"), api.deletePassenger);

router.get("/wishlist", authenticate, api.listWishlist);
router.post("/wishlist", authenticate, api.addWishlist);
router.delete("/wishlist/:id", authenticate, api.removeWishlist);
router.get("/reviews", api.listReviews);
router.get("/reviews/mine", authenticate, authorize("passenger"), api.listMyReviews);
router.post("/reviews", authenticate, api.addReview);
router.delete("/reviews/:id", authenticate, api.deleteReview);
router.get("/stories", api.listStories);
router.post("/stories", authenticate, uploadStory, api.addStory);
router.post("/stories/:id/like", authenticate, api.toggleLike);
router.get("/stories/:id/comments", api.listStoryComments);
router.post("/stories/:id/comments", authenticate, api.addComment);
router.get("/admin/dashboard", authenticate, authorize("admin"), api.getDashboard);
router.get("/admin/reports", authenticate, authorize("admin"), api.adminReports);
router.get("/admin/moderation", authenticate, authorize("admin"), api.adminModeration);
router.put("/admin/reviews/:id", authenticate, authorize("admin"), api.moderateReview);
router.delete("/admin/reviews/:id", authenticate, authorize("admin"), api.deleteReview);
router.put("/admin/stories/:id", authenticate, authorize("admin"), api.moderateStory);
router.delete("/admin/stories/:id", authenticate, authorize("admin"), api.deleteStory);
router.get("/passenger/dashboard", authenticate, authorize("passenger"), api.getDashboard);
router.post("/contact", api.createContact);
router.post("/newsletter", api.subscribeNewsletter);

export default router;
