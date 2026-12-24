import { useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { getApiError } from '../services/api.js';
import { placeService } from '../services/place.service.js';
import { StarPicker } from './StarRating.jsx';

// Create, update or delete the logged-in user's review for a place.
// The parent passes `key` so this form resets when the existing review changes.
const ReviewForm = ({ placeId, myReview, onSaved, onDeleted }) => {
  const [rating, setRating] = useState(myReview?.rating ?? 0);
  const [comment, setComment] = useState(myReview?.comment ?? '');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (rating < 1) {
      setError('Pick a star rating first.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await placeService.saveReview(placeId, { rating, comment: comment.trim() });
      onSaved?.(data);
      setMessage(
        myReview ? 'Your review was updated. Thanks!' : 'Thanks for sharing your review!',
      );
    } catch (err) {
      setError(getApiError(err, 'Could not save your review.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!myReview) return;
    if (!window.confirm('Delete your review?')) return;

    setError('');
    setMessage('');
    setDeleting(true);
    try {
      const data = await placeService.deleteReview(placeId, myReview._id);
      onDeleted?.(data);
    } catch (err) {
      setError(getApiError(err, 'Could not delete your review.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-vermilion/30 bg-vermilion/10 px-4 py-3 text-sm text-vermilion-dark"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-lg border border-teal/25 bg-teal/[0.07] px-4 py-3 text-sm text-teal"
        >
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <StarPicker value={rating} onChange={setRating} />
        <span className="text-sm text-ink-soft">
          {rating ? `${rating} / 5` : 'Tap the stars to rate'}
        </span>
      </div>

      <div>
        <label className="label" htmlFor="review-comment">
          Your experience{' '}
          <span className="ml-1 font-sans text-[11px] font-normal tracking-normal text-ink-mute normal-case">
            (optional)
          </span>
        </label>
        <textarea
          id="review-comment"
          className="input min-h-24 resize-y"
          placeholder="What did you try? How were the prices, taste, service or quality?"
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={submitting || deleting} className="btn-primary py-2.5 text-sm">
          {submitting ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Saving…
            </>
          ) : (
            <>
              <Send size={15} aria-hidden="true" /> {myReview ? 'Update review' : 'Post review'}
            </>
          )}
        </button>
        {myReview && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={submitting || deleting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border-[1.5px] border-vermilion/30 bg-cream px-4 py-2.5 text-sm font-semibold text-vermilion-dark transition hover:bg-vermilion/10 disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 size={15} aria-hidden="true" />
            )}
            {deleting ? 'Deleting…' : 'Delete review'}
          </button>
        )}
      </div>
    </form>
  );
};

export default ReviewForm;
