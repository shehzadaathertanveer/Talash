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
          className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-xl border border-lime-300/25 bg-lime-300/10 px-4 py-3 text-sm text-lime-200"
        >
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <StarPicker value={rating} onChange={setRating} />
        <span className="text-sm text-zinc-400">
          {rating ? `${rating} / 5` : 'Tap the stars to rate'}
        </span>
      </div>

      <div>
        <label className="label" htmlFor="review-comment">
          Your experience <span className="font-normal text-zinc-500 normal-case">(optional)</span>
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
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
