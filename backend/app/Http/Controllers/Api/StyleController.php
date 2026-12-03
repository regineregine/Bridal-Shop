<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\RecommendationService;
use Illuminate\Http\Request;

/** "Find My Dream Gown" questionnaire. */
class StyleController extends Controller
{
    public static function rules(): array
    {
        return [
            'wedding_date' => 'nullable|date|after:today',
            'venue' => 'nullable|in:'.implode(',', array_keys(RecommendationService::VENUE_STYLES)),
            'theme' => 'nullable|in:'.implode(',', array_keys(RecommendationService::THEME_STYLES)),
            'silhouette' => 'nullable|in:any,Ball Gown,A-Line,Mermaid,Flowing',
            'neckline' => 'nullable|in:any,Off-Shoulder,Sweetheart,V-Neck,High Neck',
            'fabrics' => 'nullable|array|max:5',
            'fabrics.*' => 'in:Satin,Lace,Tulle,Chiffon',
            'personal_style' => 'nullable|in:romantic,minimalist,classic,royal,bohemian',
            'budget' => 'nullable|in:'.implode(',', array_keys(RecommendationService::BUDGETS)),
            'coverage' => 'nullable|in:any,minimal,moderate,full',
        ];
    }

    /** Public: guests can take the questionnaire without an account. */
    public function recommend(Request $request, RecommendationService $service)
    {
        $answers = $request->validate(self::rules());

        return $service->recommend($answers);
    }

    public function show(Request $request)
    {
        return ['answers' => $request->user()->styleProfile?->answers];
    }

    public function save(Request $request)
    {
        $answers = $request->validate(self::rules());
        $user = $request->user();
        $user->styleProfile()->updateOrCreate(['user_id' => $user->id], ['answers' => $answers]);

        // The questionnaire's wedding date also fills the profile if the customer hasn't set one.
        if (! empty($answers['wedding_date']) && ! $user->wedding_date) {
            $user->wedding_date = $answers['wedding_date'];
            $user->save();
        }

        return ['answers' => $answers];
    }
}
