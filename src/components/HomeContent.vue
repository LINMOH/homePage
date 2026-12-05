<template>
  <main class="content">
    <!-- 英雄区：巨大的留白与极端的字号对比 -->
    <section class="hero">
      <h1 class="massive-title" v-html="typedTitle"></h1>
      <p class="subtitle">{{ content.hero.subtitle }}</p>
    </section>

    <!-- 关于部分 -->
    <section id="about" class="section">
      <div class="section-header">
        <h2 class="section-title">{{ content.about.title }}</h2>
      </div>
      <div class="about-content">
        <p class="about-text" v-html="content.about.text"></p>
        <div class="stats-grid">
          <div v-for="(stat, index) in content.about.stats" :key="index" class="stat-item">
            <div class="stat-number">{{ stat.number }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 项目部分 -->
    <section id="projects" class="section">
      <div class="section-header">
        <h2 class="section-title">{{ content.projects.title }}</h2>
      </div>
      <div class="grid">
        <a
          v-for="(project, index) in content.projects.items"
          :key="project.id"
          :href="project.link"
          target="_blank"
          rel="noopener noreferrer"
          class="card"
        >
          <div class="card-meta">00{{ index + 1 }} / {{ project.status }}</div>
          <h3 class="card-title">{{ project.title }}</h3>
          <p class="card-desc">{{ getProjectDescription(project) }}</p>
          <div v-if="project.link && project.link.includes('github.com')" class="github-stats">
            <template v-if="githubProjectsLoading">
              <div class="github-stat">
                <span class="github-value skeleton-text">---</span>
              </div>
            </template>
            <template v-else>
              <div class="github-stat">
                <i class="fa-solid fa-star github-icon"></i>
                <span class="github-value">{{ getProjectInfo(project.id)?.stars || 0 }}</span>
              </div>
              <div class="github-stat">
                <i class="fa-solid fa-code-fork github-icon"></i>
                <span class="github-value">{{ getProjectInfo(project.id)?.forks || 0 }}</span>
              </div>
              <div class="github-stat">
                <i class="fa-solid fa-circle github-icon"></i>
                <span class="github-value">{{ getProjectInfo(project.id)?.language || 'N/A' }}</span>
              </div>
            </template>
          </div>
        </a>
      </div>
    </section>

    <!-- 团队部分 -->
    <section id="team" class="section" ref="teamSectionRef">
      <div class="section-header">
        <h2 class="section-title">{{ content.team.title }}</h2>
      </div>
      <div class="about-content">
        <div class="team-logo" :class="{ 'animate': isTeamVisible }">
          <a href="https://taten.org/" target="_blank" rel="noopener noreferrer" class="team-logo-link">
            <img :src="getPublicPath(content.team.logo)" :alt="content.team.title" loading="lazy" />
          </a>
        </div>
        <p class="about-text" v-html="content.team.text"></p>
      </div>
    </section>

    <!-- 友链部分 -->
    <section id="friends" class="section">
      <div class="section-header">
        <h2 class="section-title">{{ content.friends.title }}</h2>
      </div>
      <div class="friends-grid">
        <a
          v-for="(friend, index) in friends"
          :key="friend.id"
          :href="friend.link"
          target="_blank"
          rel="noopener noreferrer"
          class="friend-card"
        >
          <div class="friend-meta">00{{ index + 1 }} / {{ friend.status || 'ACTIVE' }}</div>
          <div class="friend-content">
            <div class="friend-avatar">
              <img :src="getPublicPath(friend.avatar)" :alt="friend.name" loading="lazy" />
            </div>
            <h3 class="friend-name">{{ friend.name }}</h3>
          </div>
        </a>
      </div>
    </section>

    <!-- 联系方式部分 -->
    <section id="contact" class="section">
      <div class="section-header">
        <h2 class="section-title">{{ content.contact.title }}</h2>
      </div>
      <div class="grid">
        <a
          v-for="(contact, index) in content.contact.items"
          :key="contact.id"
          :href="contact.link"
          target="_blank"
          rel="noopener noreferrer"
          class="card"
        >
          <div class="card-meta">00{{ index + 1 }} / {{ contact.type }}</div>
          <h3 class="card-title">{{ contact.title }}</h3>
          <p class="card-desc">{{ contact.description }}</p>
        </a>
      </div>
    </section>

    <!-- 评论部分 -->
    <GiscusComments />
  </main>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { currentLanguage, getPublicPath, useLocaleContent } from '../locales';
import { extractRepoInfo, fetchRepoInfo } from '../api/github.js';
import { friends } from '../data/friends.js';
import GiscusComments from './GiscusComments.vue';

const { content } = useLocaleContent();

const typedTitle = ref('');
const fullTitle = computed(() => content.value.hero?.title || '');
let currentIndex = 0;

const typeWriter = () => {
  typedTitle.value = '';
  currentIndex = 0;

  const typeNextChar = () => {
    if (currentIndex < fullTitle.value.length) {
      typedTitle.value += fullTitle.value.charAt(currentIndex);
      currentIndex++;
      setTimeout(typeNextChar, 100);
    }
  };

  typeNextChar();
};

// TATEN logo 动画
const teamSectionRef = ref(null);
const isTeamVisible = ref(false);

// GitHub 项目信息
const githubProjects = ref([]);
const githubProjectsLoading = ref(false);
let githubRefreshTimer = null;

const fetchGithubProjects = async () => {
  const projects = content.value.projects?.items;
  if (!projects) return;

  githubProjectsLoading.value = true;

  const results = [];
  for (const project of projects) {
    if (project.link && project.link.includes('github.com')) {
      const repoData = extractRepoInfo(project.link);
      if (repoData) {
        const info = await fetchRepoInfo(repoData.owner, repoData.repo);
        results.push({ id: project.id, ...info });
      }
    }
  }
  githubProjects.value = results;
  githubProjectsLoading.value = false;
};

const startGithubRefreshTimer = () => {
  stopGithubRefreshTimer();
  githubRefreshTimer = setInterval(fetchGithubProjects, 5 * 60 * 1000);
};

const stopGithubRefreshTimer = () => {
  if (githubRefreshTimer) {
    clearInterval(githubRefreshTimer);
    githubRefreshTimer = null;
  }
};

// 监听语言变化，重新初始化 GitHub 项目和打字效果
watch(currentLanguage, () => {
  fetchGithubProjects();
  typeWriter();
}, { immediate: true });

const checkTeamVisibility = () => {
  if (teamSectionRef.value) {
    const rect = teamSectionRef.value.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const isVisible = rect.top < windowHeight * 0.8 && rect.bottom > 0;

    if (isVisible && !isTeamVisible.value) {
      isTeamVisible.value = true;
    }
  }
};

// 获取项目的 GitHub 信息
const getProjectInfo = (projectId) => {
  return githubProjects.value.find(p => p.id === projectId);
};

// 获取项目描述，优先使用 GitHub API 的描述
const getProjectDescription = (project) => {
  if (project.link && project.link.includes('github.com')) {
    const info = getProjectInfo(project.id);
    if (info && info.description) {
      return info.description;
    }
  }
  return project.description;
};

onMounted(() => {
  window.addEventListener('scroll', checkTeamVisibility);
  window.addEventListener('resize', checkTeamVisibility);

  startGithubRefreshTimer();

  setTimeout(checkTeamVisibility, 100);
});

onUnmounted(() => {
  stopGithubRefreshTimer();
  window.removeEventListener('scroll', checkTeamVisibility);
  window.removeEventListener('resize', checkTeamVisibility);
});
</script>

<style scoped>
/* 英雄区：巨大的留白与极端的字号对比 */
.hero {
  padding: var(--pad-lg);
  border-bottom: 1px solid var(--border-color);
}

.massive-title {
  font-size: 120px;
  line-height: 0.9;
  font-weight: 900;
  letter-spacing: -5px;
  margin-bottom: 40px;
  font-family: var(--font-family-heading);
  position: relative;
}

.massive-title::after {
  content: '|';
  animation: blink 0.7s infinite;
}

@keyframes blink {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}

.subtitle {
  font-size: 14px;
  letter-spacing: 4px;
  color: var(--text-sub);
  font-family: var(--font-family-heading);
}

/* 区块样式 */
.section {
  border-bottom: 1px solid var(--border-color);
}

.section-header {
  padding: 40px var(--pad-lg);
  border-bottom: 1px solid var(--border-color);
  background-color: var(--text-main);
}

.section-title {
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -1px;
  color: var(--bg);
  font-family: var(--font-family-heading);
}

/* 关于部分样式 */
.about-content {
  padding: var(--pad-lg);
}

.about-text {
  font-size: 16px;
  line-height: 1.8;
  color: var(--text-sub);
  margin-bottom: var(--pad-lg);
  text-align: justify;
  font-family: var(--font-family-heading);
}

.about-text :deep(.taten-link) {
  color: var(--accent);
  text-decoration: none;
  border-bottom: 1px solid var(--accent);
  transition: opacity 0.2s ease;
}

.about-text :deep(.taten-link:hover) {
  opacity: 0.7;
}

.team-logo {
  margin-bottom: var(--pad-lg);
  display: flex;
  justify-content: center;
  align-items: center;
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.6s ease-out, transform 0.6s ease-out;
}

.team-logo.animate {
  opacity: 1;
  transform: translateY(0);
}

.team-logo-link {
  display: inline-block;
  transition: opacity 0.2s ease;
}

.team-logo-link:hover {
  opacity: 0.7;
}

.team-logo-link img {
  max-width: 200px;
  height: auto;
  border: 1px solid var(--border-color);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--pad-md);
}

.stat-item {
  padding: var(--pad-md);
  border: 1px solid var(--border-color);
  text-align: center;
}

.stat-number {
  font-size: 32px;
  font-weight: 900;
  color: var(--text-main);
  margin-bottom: 8px;
}

.stat-label {
  font-size: 10px;
  color: var(--accent);
  letter-spacing: 2px;
  font-family: var(--font-family-heading);
}

/* 网格与卡片：纯二维框线 */
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.card {
  padding: 40px;
  border: 1px solid var(--border-color);
  outline: 1px solid var(--border-color);
  outline-offset: -1px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  text-decoration: none;
  color: var(--text-main);
}

.card:hover .card-title {
  color: var(--accent);
}

.card-meta {
  font-size: 10px;
  color: var(--accent);
  font-weight: bold;
  font-family: var(--font-family-heading);
}

.card-title {
  font-size: 24px;
  font-weight: 800;
  font-family: var(--font-family-heading);
}

.card-desc {
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-sub);
  font-family: var(--font-family-heading);
}

.github-stats {
  display: flex;
  gap: var(--pad-sm);
  margin-top: var(--pad-sm);
  flex-wrap: wrap;
}

.github-stat {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-sub);
  font-family: var(--font-family-heading);
}

.github-icon {
  color: var(--accent);
  font-size: 14px;
}

.github-value {
  font-weight: 500;
}

/* 友链部分样式 */
.friends-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 0;
}

.friend-card {
  padding: var(--pad-md);
  border: 1px solid var(--border-color);
  outline: 1px solid var(--border-color);
  outline-offset: -1px;
  display: flex;
  flex-direction: column;
  gap: var(--pad-xs);
  text-decoration: none;
  color: var(--text-main);
}

.friend-card:hover .friend-name {
  color: var(--accent);
}

.friend-meta {
  font-size: 10px;
  color: var(--accent);
  font-weight: bold;
  font-family: var(--font-family-heading);
}

.friend-content {
  display: flex;
  align-items: center;
  gap: var(--pad-sm);
}

.friend-avatar {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.friend-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.friend-name {
  font-size: 16px;
  font-weight: 600;
  font-family: var(--font-family-heading);
  flex: 1;
}

/* 主内容区 */
.content {
  flex: 1;
  overflow-y: auto;
}

/* 响应式调整：依然保持线框逻辑 */
@media (max-width: 1024px) {
  .massive-title {
    font-size: 80px;
  }

  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .massive-title {
    font-size: 60px;
  }

  .grid {
    grid-template-columns: 1fr;
  }

  .card {
    border-right: none;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .massive-title {
    font-size: 40px;
  }

  .section-title {
    font-size: 20px;
  }

  .card-title {
    font-size: 20px;
  }

  .stat-number {
    font-size: 24px;
  }
}
</style>
