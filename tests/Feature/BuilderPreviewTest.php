<?php

use App\Models\CvSopDocument;
use App\Models\User;
use Illuminate\Http\Testing\File;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Make a real one-pixel picture, without needing PHP's image extension.
 */
function tinyPicture(string $name): File
{
    return UploadedFile::fake()->createWithContent($name, (string) base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    ));
}

test('the owner can open the finished pages of a document', function () {
    $user = User::factory()->create(['name' => 'Amina Yusuf']);
    $document = CvSopDocument::factory()->create([
        'user_id' => $user->id,
        'details' => ['professional_title' => 'Policy graduate'],
    ]);

    $this->actingAs($user)
        ->get(route('builder-documents.preview', $document))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('builder-preview')
            ->where('canEdit', true)
            ->where('document.ownerName', 'Amina Yusuf')
            ->where('document.details.professional_title', 'Policy graduate'));
});

test('other people can reach neither a document nor its photograph', function () {
    Storage::fake('local');
    $document = CvSopDocument::factory()->create();
    $this->actingAs($document->user)
        ->post(route('builder-documents.photo.store', $document), ['photo' => tinyPicture('me.jpg')])
        ->assertOk();
    $path = $document->refresh()->photo_path;
    Storage::disk('local')->assertExists($path);
    $this->get(route('builder-documents.photo', $document))->assertOk();

    $this->actingAs(User::factory()->create());

    foreach (['edit', 'preview', 'photo'] as $page) {
        $this->get(route('builder-documents.'.$page, $document))->assertForbidden();
    }
    $this->post(route('builder-documents.photo.store', $document), ['photo' => tinyPicture('x.jpg')])->assertForbidden();
    $this->delete(route('builder-documents.photo.destroy', $document))->assertForbidden();
    expect($document->refresh()->photo_path)->toBe($path);
});

test('a photograph is replaced, checked and removed with its file', function () {
    Storage::fake('local');
    $document = CvSopDocument::factory()->create();
    $this->actingAs($document->user);
    $upload = fn (UploadedFile $file) => $this->postJson(route('builder-documents.photo.store', $document), ['photo' => $file]);

    $upload(UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf'))->assertUnprocessable();
    $upload(tinyPicture('one.jpg'))->assertOk();
    $first = $document->refresh()->photo_path;
    $upload(tinyPicture('two.png'))->assertOk();
    Storage::disk('local')->assertMissing($first);

    $second = $document->refresh()->photo_path;
    $this->delete(route('builder-documents.photo.destroy', $document))->assertOk();
    Storage::disk('local')->assertMissing($second);
    expect($document->refresh()->photo_path)->toBeNull();
});
