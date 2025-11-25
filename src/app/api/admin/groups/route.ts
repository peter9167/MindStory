import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

/**
 * GET /api/admin/groups
 * 그룹 목록 조회
 */
export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''

    const skip = (page - 1) * limit

    const where = search
      ? { name: { contains: search, mode: 'insensitive' as const } }
      : {}

    const [groups, total] = await Promise.all([
      prisma.group.findMany({
        where,
        include: {
          _count: {
            select: {
              memberships: true,
              teacherGroups: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.group.count({ where })
    ])

    const formattedGroups = groups.map(group => ({
      id: group.id,
      name: group.name,
      createdAt: group.createdAt,
      studentCount: group._count.memberships,
      teacherCount: group._count.teacherGroups
    }))

    return NextResponse.json({
      groups: formattedGroups,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching groups:', error)
    return NextResponse.json({ error: 'Failed to fetch groups' }, { status: 500 })
  }
}

/**
 * POST /api/admin/groups
 * 그룹 생성
 */
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const body = await request.json()
    const { name } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Group name is required' },
        { status: 400 }
      )
    }

    const trimmedName = name.trim()

    // 중복 이름 확인
    const existingGroup = await prisma.group.findUnique({
      where: { name: trimmedName }
    })

    if (existingGroup) {
      return NextResponse.json(
        { error: 'Group with this name already exists' },
        { status: 409 }
      )
    }

    const group = await prisma.group.create({
      data: {
        name: trimmedName,
        createdBy: authResult.user!.id
      }
    })

    return NextResponse.json(group, { status: 201 })
  } catch (error) {
    console.error('Error creating group:', error)
    return NextResponse.json({ error: 'Failed to create group' }, { status: 500 })
  }
}
