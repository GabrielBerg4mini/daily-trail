<?php

namespace App\Http\Controllers;

use App\Enums\ErrorCode;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'password', 'timezone']));

        return $this->authenticated($user, 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        // Always do one password check, even for an unknown e-mail: otherwise the response time
        // tells whether the account exists. The answer is the same for both failures.
        $valid = Hash::check($request->validated('password'), $user?->password ?? self::dummyHash());

        if ($user === null || ! $valid) {
            return ApiError::response(ErrorCode::InvalidCredentials, 'Invalid credentials.', 422);
        }

        return $this->authenticated($user, 200);
    }

    public function logout(Request $request): Response
    {
        // Only the token that made this request: the other sessions of the user stay logged in.
        $token = $request->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->noContent();
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    private function authenticated(User $user, int $status): JsonResponse
    {
        // The 7-day expiry comes from `sanctum.expiration` (convention C-03).
        return response()->json([
            'token' => $user->createToken('auth')->plainTextToken,
            'data' => (new UserResource($user))->resolve(),
        ], $status);
    }

    /** A real hash made once per PHP process, with the configured cost, to equalize the timing. */
    private static function dummyHash(): string
    {
        static $hash = null;

        return $hash ??= Hash::make(Str::random(40));
    }
}
