CREATE TRIGGER apply_dealer_review AFTER INSERT ON dealer_reviews BEGIN
 UPDATE showrooms SET status=NEW.decision,review_method=NEW.method,reviewed=NEW.reviewed,revised=revised+1
 WHERE member=NEW.member AND revised=NEW.revision AND status='pending';
END;
