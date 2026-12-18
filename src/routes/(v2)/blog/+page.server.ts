export async function load({ parent }) {
  const { aiPosts } = await parent();
  return { posts: aiPosts };
}
