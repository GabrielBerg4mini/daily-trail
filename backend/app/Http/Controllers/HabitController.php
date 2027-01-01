<?php

namespace App\Http\Controllers;

use App\Http\Requests\HabitRequest;
use App\Http\Resources\HabitResource;
use App\Models\Habit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class HabitController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        // Always through the user's own relation: another user's habit is never even loaded.
        $habits = $request->user()->habits()
            ->when(
                $request->boolean('archived'),
                fn ($query) => $query->whereNotNull('archived_at'),
                fn ($query) => $query->whereNull('archived_at'),
            )
            ->orderBy('id')
            ->get();

        return HabitResource::collection($habits);
    }

    public function store(HabitRequest $request): JsonResponse
    {
        $habit = $request->user()->habits()->create($request->habitAttributes());

        return (new HabitResource($habit))->response()->setStatusCode(201);
    }

    public function update(HabitRequest $request, Habit $habit): HabitResource
    {
        // The owner was already checked by HabitRequest::authorize(), before the validation.
        $habit->update($request->habitAttributes());

        return new HabitResource($habit);
    }

    public function destroy(Habit $habit): Response
    {
        Gate::authorize('delete', $habit);

        $habit->delete();

        return response()->noContent();
    }

    public function archive(Habit $habit): HabitResource
    {
        Gate::authorize('update', $habit);

        // Idempotent: archiving twice keeps the date of the first time.
        if (! $habit->isArchived()) {
            $habit->forceFill(['archived_at' => now()])->save();
        }

        return new HabitResource($habit);
    }

    public function unarchive(Habit $habit): HabitResource
    {
        Gate::authorize('update', $habit);

        $habit->forceFill(['archived_at' => null])->save();

        return new HabitResource($habit);
    }
}
