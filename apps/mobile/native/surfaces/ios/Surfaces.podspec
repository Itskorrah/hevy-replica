Pod::Spec.new do |s|
  s.name = 'Surfaces'
  s.version = '1.0.0'
  s.summary = 'Bridge to the lock screen surfaces'
  s.license = 'UNLICENSED'
  s.author = 'Project authors'
  s.homepage = 'https://example.invalid'
  s.platforms = { :ios => '16.4' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
end
