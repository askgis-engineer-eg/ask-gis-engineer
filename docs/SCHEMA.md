# Firestore schema (all docs carry createdAt/updatedAt timestamps; owned docs carry `uid`)
- users/{uid}: uid, displayName, email, photoURL, isAnonymous, plan ('free'|'premium', admin-set only)
- categories/{id}: title{ar,en}, icon, order, published
- courses/{id}: categoryId, title, description, level, premium, imageUrl?, order, published
- lessons/{id}: courseId, title, description, steps[{ar,en}], imageUrls[], videoUrl?, reference?, level, minutes, related[], premium, order, published
- projects/{id}: title, description, requiredData, objectives[], steps[], expected, level, premium, order, published
- conversations/{id}: uid, title; subcollection messages/{id}: uid, role('user'|'assistant'), text, imagePath?, createdAt
- bookmarks/{uid_lessonId}: uid, lessonId
- user_progress/{uid_lessonId}: uid, lessonId, completed
- reports/{id}: uid, conversationId, messageId, question, answer, reason, status('open'|'resolved')
- rate_limits/{uid_YYYY-MM-DD}: server only (count, lastAt, expireAt; set a TTL policy on expireAt)
Storage: users/{uid}/uploads/*, users/{uid}/profile.jpg (private); content/** (admin write, signed-in read)
