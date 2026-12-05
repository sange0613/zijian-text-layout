import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from './App'
import { DEFAULT_EDITOR_STATE } from './state/editorState'
import { createSavedLayoutRecord } from './state/savedLayoutRecords'

it('imports an exported record file and applies its saved text', async () => {
  const user = userEvent.setup()
  render(<App />)
  const record = createSavedLayoutRecord({ ...DEFAULT_EDITOR_STATE, title: '文件中的文字' }, '导入模板')
  const file = new File([
    JSON.stringify({ app: 'zijian-text-layout', version: 1, records: [record] }),
  ], '记录.json', { type: 'application/json' })
  expect(screen.getByRole('button', { name: '导入记录' })).toBeEnabled()
  await user.upload(screen.getByLabelText('选择记录文件'), file)
  await waitFor(() => expect(screen.getByText('已导入 1 条记录')).toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: '使用记录：导入模板' }))
  expect(screen.getByLabelText('标题内容')).toHaveValue('文件中的文字')
})

vi.mock('./background/prepareBackgroundImage', () => ({
  prepareBackgroundImage: vi.fn(async (file: File) => ({
    url: 'blob:poster',
    name: file.name,
    positionX: 50,
    positionY: 50,
    opacity: 100,
    blur: 0,
    aspectRatio: 1,
  })),
}))

it('renders the simple editor workspace', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: '字间' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(screen.getByRole('complementary', { name: '文字与样式' })).toBeInTheDocument()
  expect(screen.getByLabelText('排版预览')).toBeInTheDocument()
  expect(screen.getByRole('complementary', { name: '排版与画布' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '下载 PNG' })).toBeInTheDocument()
  expect(screen.getAllByRole('option', { name: /思源|得意|汇文/ })).toHaveLength(12)
})

it('places title and body adjustments beside their matching text inputs', () => {
  render(<App />)

  const textEditor = screen.getByRole('complementary', { name: '文字与样式' })
  const titleSettings = screen.getByRole('group', { name: '标题样式' })
  const bodySettings = screen.getByRole('group', { name: '正文样式' })

  expect(textEditor).toContainElement(screen.getByLabelText('标题内容'))
  expect(textEditor).toContainElement(titleSettings)
  expect(textEditor).toContainElement(screen.getByLabelText('正文内容'))
  expect(textEditor).toContainElement(bodySettings)
  expect(titleSettings).toContainElement(screen.getByLabelText('标题字体'))
  expect(titleSettings).toContainElement(screen.getByLabelText('标题字号'))
  expect(titleSettings).toContainElement(screen.getByLabelText('标题左右位置'))
  expect(titleSettings).toContainElement(screen.getByLabelText('标题上下位置'))
  expect(bodySettings).toContainElement(screen.getByLabelText('正文字体'))
  expect(bodySettings).toContainElement(screen.getByLabelText('正文字号'))
  expect(bodySettings).toContainElement(screen.getByLabelText('正文左右位置'))
  expect(bodySettings).toContainElement(screen.getByLabelText('正文上下位置'))
})

it('opens the matching text settings from a focused canvas block', () => {
  render(<App />)
  const title = screen.getByLabelText('编辑标题').closest('details')
  const body = screen.getByLabelText('编辑正文').closest('details')
  expect(title).toHaveAttribute('open')
  expect(body).not.toHaveAttribute('open')
  fireEvent.keyDown(screen.getByTestId('preview-body'), { key: 'Enter' })
  expect(screen.getByRole('region', { name: '正文' })).toHaveFocus()
  expect(body).toHaveAttribute('open')
  expect(title).not.toHaveAttribute('open')
  fireEvent.keyDown(screen.getByTestId('preview-title'), { key: ' ' })
  expect(screen.getByRole('region', { name: '标题' })).toHaveFocus()
  expect(screen.getByRole('button', { name: '撤销' })).toBeDisabled()
  fireEvent.click(screen.getByLabelText('编辑署名'))
  expect(screen.getByLabelText('编辑署名').closest('details')).toHaveAttribute('open')
  expect(title).not.toHaveAttribute('open')
})

it('samples current title copy without applying a font until a sample is selected', async () => {
  const user = userEvent.setup()
  render(<App />)
  fireEvent.change(screen.getByLabelText('标题内容'), { target: { value: '山间咖啡' } })
  const picker = screen.getByLabelText('标题字体')
  expect(picker.querySelector('optgroup')).toHaveAttribute('label', '常用字体')
  expect(screen.getByLabelText('标题更多设置').closest('details')).not.toHaveAttribute('open')
  await user.click(screen.getByLabelText('标题字体试样'))
  const option = await screen.findByRole('button', { name: '思源黑体 山间咖啡' })
  expect(picker).toHaveValue('smiley')
  await user.click(option)
  expect(picker).toHaveValue('source-sans')
  expect(screen.getByLabelText('标题内容')).toHaveValue('山间咖啡')
})

it('groups canvas background controls with global layout settings', () => {
  render(<App />)

  const textEditor = screen.getByRole('complementary', { name: '文字与样式' })
  const stylePanel = screen.getByRole('complementary', { name: '排版与画布' })
  const background = screen.getByRole('region', { name: '画布背景' })

  expect(textEditor).not.toContainElement(background)
  expect(stylePanel).toContainElement(background)
})

it('keeps canvas controls collapsed until needed and shows the selected size', async () => {
  const user = userEvent.setup()
  render(<App />)
  const size = screen.getByLabelText('编辑尺寸')
  const template = screen.getByLabelText('编辑模板')
  const background = screen.getByLabelText('编辑背景')
  expect(size).toHaveTextContent('小红书 3:4')
  expect(background).toHaveTextContent('纯色')
  expect(size.closest('details')).not.toHaveAttribute('open')
  await user.click(size)
  await user.click(screen.getByRole('button', { name: /方图 1:1/ }))
  await user.click(template)
  expect(template.closest('details')).toHaveAttribute('open')
  expect(size.closest('details')).not.toHaveAttribute('open')
  expect(size).toHaveTextContent('方图 1:1')
})

it('updates the preview text and size immediately', async () => {
  const user = userEvent.setup()
  render(<App />)

  const title = screen.getByLabelText('标题内容')
  await user.clear(title)
  await user.type(title, '夏日来信')

  expect(screen.getByTestId('preview-title')).toHaveTextContent('夏日来信')

  await user.click(screen.getByRole('button', { name: /方图 1:1/ }))
  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-size', '1080x1080')
})

it('keeps the body and signature inputs roomy for longer text', () => {
  render(<App />)

  expect(screen.getByLabelText('正文内容')).toHaveClass('body-textarea')
  expect(screen.getByLabelText('正文内容')).toHaveAttribute('rows', '5')
  expect(screen.getByLabelText('署名文字')).toHaveClass('signature-input')
  expect(screen.getByLabelText('署名文字')).toHaveAttribute('rows', '2')
})

it('applies a custom canvas size and can switch back to a preset', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.clear(screen.getByLabelText('自定义宽度'))
  await user.type(screen.getByLabelText('自定义宽度'), '1600')
  await user.clear(screen.getByLabelText('自定义高度'))
  await user.type(screen.getByLabelText('自定义高度'), '900')
  await user.click(screen.getByRole('button', { name: '应用自定义尺寸' }))

  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-size', '1600x900')
  expect(screen.getByRole('region', { name: '排版预览' })).toHaveTextContent('自定义 · 1600 × 900')

  await user.click(screen.getByRole('button', { name: /方图 1:1/ }))
  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-size', '1080x1080')
})

it('updates title typography independently', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.selectOptions(screen.getByLabelText('标题字体'), 'smiley')
  fireEvent.change(screen.getByRole('slider', { name: '标题字号' }), { target: { value: '80' } })
  fireEvent.change(screen.getByLabelText('标题颜色'), { target: { value: '#ff0000' } })

  expect(screen.getByTestId('preview-title')).toHaveStyle({
    color: '#ff0000',
    fontSize: '80px',
  })
  expect(screen.getByTestId('preview-title').getAttribute('style')).toContain('Smiley Sans')
  expect(screen.getByTestId('preview-body').getAttribute('style')).not.toContain('Smiley Sans')
})

it('uses the bundled poster fonts for every text type and restores them after reopening', async () => {
  const user = userEvent.setup()
  const view = render(<App />)
  await user.selectOptions(screen.getByLabelText('标题字体'), 'qiji-combo')
  await user.selectOptions(screen.getByLabelText('正文字体'), 'zhuque-fangsong')
  await user.selectOptions(screen.getByLabelText('署名字体'), 'nano-oldsong-a')
  await user.click(screen.getByRole('button', { name: '添加文字' }))
  await user.selectOptions(screen.getByLabelText('自定义文字字体'), 'siyin-song')
  view.unmount()
  render(<App />)
  expect(screen.getByLabelText('标题字体')).toHaveValue('qiji-combo')
  expect(screen.getByLabelText('正文字体')).toHaveValue('zhuque-fangsong')
  expect(screen.getByLabelText('署名字体')).toHaveValue('nano-oldsong-a')
  expect(screen.getByLabelText('自定义文字字体')).toHaveValue('siyin-song')
  expect(screen.getByTestId('preview-title').getAttribute('style')).toContain('Zijian Qiji')
})

it('applies a pure text layout preset and still allows manual size tweaks', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: '纯文字排版' }))
  await user.click(screen.getByRole('button', { name: /标题压底/ }))

  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-layout', 'number-focus')
  expect(screen.getByTestId('preview-title')).toHaveStyle({
    fontSize: '96px',
    fontWeight: '800',
  })
  expect(screen.getByTestId('preview-title').getAttribute('style')).toContain('Smiley Sans')
  expect(screen.getByTestId('preview-body').getAttribute('style')).toContain('Smiley Sans')
  expect(screen.getByLabelText('标题字体')).toHaveValue('smiley')
  expect(screen.getByLabelText('正文字体')).toHaveValue('smiley')

  fireEvent.change(screen.getByRole('slider', { name: '标题字号' }), {
    target: { value: '104' },
  })

  expect(screen.getByTestId('preview-title')).toHaveStyle({ fontSize: '104px' })
  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-layout', 'number-focus')
})

it('adds six text-only presets and lays out a comparison without replacing the draft', async () => {
  const user = userEvent.setup()
  render(<App />)
  const body = '方案 A\n二十分钟\n\n方案 B\n十分钟'
  fireEvent.change(screen.getByLabelText('标题内容'), { target: { value: '怎么选？' } })
  fireEvent.change(screen.getByLabelText('正文内容'), { target: { value: body } })
  await user.click(screen.getByLabelText('编辑模板'))
  await user.click(screen.getByRole('button', { name: '纯文字排版' }))
  for (const label of ['数字清单', '问答封面', '步骤教程', '双栏对比', '避坑提醒', '三行大字报']) {
    expect(screen.getByRole('button', { name: new RegExp(label) })).toBeVisible()
  }
  await user.click(screen.getByRole('button', { name: /双栏对比/ }))
  const previewBody = screen.getByTestId('preview-body')
  expect(previewBody).toHaveClass('text-card-comparison')
  expect(Array.from(previewBody.children, (element) => element.textContent)).toEqual(['方案 A\n二十分钟', '方案 B\n十分钟'])
  expect(screen.getByTestId('preview-title')).toHaveTextContent('怎么选？')
  expect(screen.getByLabelText('正文内容')).toHaveValue(body)
  expect(screen.queryByTestId('preview-image-frame')).toBeNull()
  fireEvent.change(screen.getByLabelText('正文内容'), { target: { value: '一个段落' } })
  expect(previewBody).not.toHaveClass('text-card-comparison')
  expect(previewBody).toHaveTextContent('一个段落')
})

it('applies a photo composition, keeps the uploaded image and allows independent typography adjustments', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.upload(screen.getByLabelText('上传背景图'), new File(['image'], 'photo.jpg', { type: 'image/jpeg' }))
  fireEvent.change(screen.getByRole('slider', { name: '背景图左右位置' }), { target: { value: '25' } })
  await user.click(screen.getByRole('button', { name: /左文右图/ }))
  expect(screen.getByTestId('preview-image-frame')).toHaveStyle({ left: '46%', width: '54%' })
  expect(screen.getByTestId('preview-background-image')).toHaveStyle({ objectPosition: '25% 50%' })
  expect(screen.getByTestId('preview-title')).toHaveStyle({ width: '32%', textAlign: 'left' })
  await user.click(screen.getByRole('button', { name: '标题右对齐' }))
  fireEvent.change(screen.getByRole('slider', { name: '标题文字宽度' }), { target: { value: '38' } })
  expect(screen.getByTestId('preview-title')).toHaveStyle({ width: '38%', textAlign: 'right' })
  await user.click(screen.getByRole('button', { name: /底部压字/ }))
  expect(screen.getByTestId('preview-title')).toHaveStyle({ color: '#FFFFFF' })
  expect(screen.getByTestId('preview-image-frame')).toHaveStyle({ left: '0%', width: '100%' })
  expect(screen.getByLabelText('标题字体')).toHaveValue('smiley')
  expect(screen.getByLabelText('正文字体')).toHaveValue('smiley')
})

it('zooms an uploaded background in and out without changing canvas size and can reset to cover', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.upload(screen.getByLabelText('上传背景图'), new File(['image'], 'photo.jpg', { type: 'image/jpeg' }))
  const slider = screen.getByRole('slider', { name: '背景图缩放' })
  const image = screen.getByTestId('preview-background-image')
  expect(slider).toHaveValue('100')
  fireEvent.change(slider, { target: { value: '50' } })
  expect(image).toHaveStyle({ height: '50%', top: '25%', objectFit: 'fill' })
  fireEvent.change(slider, { target: { value: '200' } })
  expect(image).toHaveStyle({ height: '200%', top: '-50%' })
  expect(screen.getByTestId('preview-canvas')).toHaveAttribute('data-size', '1242x1656')
  await user.click(screen.getByRole('button', { name: '重置背景图缩放' }))
  expect(slider).toHaveValue('100')
  expect(image.style.height).toBe('')
})

it('moves the title and body independently with position sliders', () => {
  render(<App />)

  fireEvent.change(screen.getByRole('slider', { name: '标题左右位置' }), {
    target: { value: '24' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '标题上下位置' }), {
    target: { value: '32' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '正文左右位置' }), {
    target: { value: '72' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '正文上下位置' }), {
    target: { value: '78' },
  })

  expect(screen.getByTestId('preview-title')).toHaveStyle({
    left: '24%',
    top: '32%',
  })
  expect(screen.getByTestId('preview-body')).toHaveStyle({
    left: '72%',
    top: '78%',
  })
})

it('centers title and body with quick position actions', async () => {
  const user = userEvent.setup()
  render(<App />)

  fireEvent.change(screen.getByRole('slider', { name: '标题左右位置' }), {
    target: { value: '18' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '正文上下位置' }), {
    target: { value: '82' },
  })
  await user.click(screen.getByRole('button', { name: '标题水平居中' }))
  await user.click(screen.getByRole('button', { name: '正文垂直居中' }))

  expect(screen.getByTestId('preview-title')).toHaveStyle({ left: '50%' })
  expect(screen.getByTestId('preview-body')).toHaveStyle({ top: '50%' })
})

it('undoes and redoes editor changes from the toolbar', async () => {
  const user = userEvent.setup()
  render(<App />)
  const title = screen.getByLabelText('标题内容')
  const originalTitle = title.getAttribute('value') ?? (title as HTMLTextAreaElement).value

  fireEvent.change(title, { target: { value: '可以撤销的标题' } })
  expect(screen.getByRole('button', { name: '撤销' })).toBeEnabled()
  await user.click(screen.getByRole('button', { name: '撤销' }))
  expect(title).toHaveValue(originalTitle)

  await user.click(screen.getByRole('button', { name: '重做' }))
  expect(title).toHaveValue('可以撤销的标题')
})

it('adds multiple custom text blocks and moves the selected one', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: '添加文字' }))
  await user.clear(screen.getByLabelText('自定义文字内容'))
  await user.type(screen.getByLabelText('自定义文字内容'), '第一条补充')

  await user.click(screen.getByRole('button', { name: '添加文字' }))
  await user.clear(screen.getByLabelText('自定义文字内容'))
  await user.type(screen.getByLabelText('自定义文字内容'), '第二条重点')

  fireEvent.change(screen.getByRole('slider', { name: '自定义文字左右位置' }), {
    target: { value: '72' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '自定义文字上下位置' }), {
    target: { value: '28' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '自定义文字字号' }), {
    target: { value: '46' },
  })

  const first = screen
    .getAllByText('第一条补充')
    .find((element) => element.classList.contains('preview-custom-text'))
  const second = screen
    .getAllByText('第二条重点')
    .find((element) => element.classList.contains('preview-custom-text'))
  expect(first).toBeInTheDocument()
  expect(second).toHaveStyle({
    left: '72%',
    top: '28%',
    fontSize: '46px',
  })
})

it('saves the current text and layout as a reusable local record', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('保存记录名称'), '我的收藏模板')
  await user.clear(screen.getByLabelText('标题内容'))
  await user.type(screen.getByLabelText('标题内容'), '我的常用排版')
  await user.click(screen.getByRole('button', { name: '纯文字排版' }))
  await user.click(screen.getByRole('button', { name: /标题压底/ }))
  fireEvent.change(screen.getByRole('slider', { name: '标题字号' }), {
    target: { value: '104' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '标题左右位置' }), {
    target: { value: '24' },
  })

  await user.click(screen.getByRole('button', { name: '保存当前记录' }))
  expect(screen.getByText('已保存')).toBeInTheDocument()

  await user.clear(screen.getByLabelText('标题内容'))
  await user.type(screen.getByLabelText('标题内容'), '临时内容')
  await user.click(screen.getByRole('button', { name: /大标题居中/ }))

  await user.click(
    screen.getByRole('button', { name: '使用记录：我的收藏模板' }),
  )

  expect(screen.getByLabelText('标题内容')).toHaveValue('我的常用排版')
  expect(screen.getByTestId('preview-canvas')).toHaveAttribute(
    'data-layout',
    'number-focus',
  )
  expect(screen.getByTestId('preview-title')).toHaveStyle({
    fontSize: '104px',
    left: '24%',
  })
})

it('renames saved records and exports them as a JSON file', async () => {
  const user = userEvent.setup()
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  render(<App />)

  await user.type(screen.getByLabelText('保存记录名称'), '旧名字')
  await user.click(screen.getByRole('button', { name: '保存当前记录' }))

  const nameInput = screen.getByLabelText('记录名称：旧名字')
  await user.clear(nameInput)
  await user.type(nameInput, '小红书封面模板')
  await user.tab()

  expect(screen.getByLabelText('记录名称：小红书封面模板')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '导出记录' }))

  expect(URL.createObjectURL).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'application/json;charset=utf-8' }),
  )
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:records')
  expect(click).toHaveBeenCalled()

  click.mockRestore()
})

it('keeps saved layout records after the app is reopened and allows deletion', async () => {
  const user = userEvent.setup()
  const firstRender = render(<App />)

  await user.clear(screen.getByLabelText('标题内容'))
  await user.type(screen.getByLabelText('标题内容'), '下次继续')
  await user.click(screen.getByRole('button', { name: '保存当前记录' }))
  firstRender.unmount()

  render(<App />)
  expect(
    screen.getByRole('button', { name: '使用记录：下次继续' }),
  ).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '删除记录：下次继续' }))
  expect(
    screen.queryByRole('button', { name: '使用记录：下次继续' }),
  ).not.toBeInTheDocument()
  expect(screen.getByText('还没有保存记录')).toBeInTheDocument()
})

it('favorites saved records and filters them by name', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('保存记录名称'), '常用金句')
  await user.click(screen.getByRole('button', { name: '保存当前记录' }))
  await user.click(screen.getByRole('button', { name: '收藏记录：常用金句' }))
  expect(screen.getByRole('button', { name: '取消收藏记录：常用金句' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await user.type(screen.getByLabelText('搜索保存记录'), '不存在')
  expect(screen.getByText('没有找到匹配记录')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '使用记录：常用金句' })).not.toBeInTheDocument()

  await user.clear(screen.getByLabelText('搜索保存记录'))
  await user.type(screen.getByLabelText('搜索保存记录'), '金句')
  expect(screen.getByRole('button', { name: '使用记录：常用金句' })).toBeInTheDocument()
})

it('disables export when both text fields are empty', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.clear(screen.getByLabelText('标题内容'))
  await user.clear(screen.getByLabelText('正文内容'))

  expect(screen.getByRole('button', { name: '下载 PNG' })).toBeDisabled()
  expect(screen.getByText('请输入文字内容')).toBeInTheDocument()
})

it.each([
  { label: '左上', expectedStyle: { top: '6%', textAlign: 'left' } },
  { label: '上中', expectedStyle: { top: '6%', textAlign: 'center' } },
  { label: '右上', expectedStyle: { top: '6%', textAlign: 'right' } },
  { label: '左下', expectedStyle: { bottom: '6%', textAlign: 'left' } },
  { label: '下中', expectedStyle: { bottom: '6%', textAlign: 'center' } },
  { label: '右下', expectedStyle: { bottom: '6%', textAlign: 'right' } },
])('moves the signature to $label', async ({ label, expectedStyle }) => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')
  await user.click(screen.getByRole('button', { name: label }))

  expect(screen.getByTestId('preview-signature')).toHaveTextContent('摄影 / 林野')
  expect(screen.getByTestId('preview-signature')).toHaveStyle(expectedStyle)
})

it('allows export when only the signature has content', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.clear(screen.getByLabelText('标题内容'))
  await user.clear(screen.getByLabelText('正文内容'))
  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')

  expect(screen.getByRole('button', { name: '下载 PNG' })).toBeEnabled()
})

it('keeps the signature font independent from the body font', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')
  await user.selectOptions(screen.getByLabelText('署名字体'), 'huiwen-mincho')
  await user.selectOptions(screen.getByLabelText('正文字体'), 'source-serif')

  expect(screen.getByTestId('preview-signature').getAttribute('style')).toContain('Huiwen Mincho')
  expect(screen.getByTestId('preview-body').getAttribute('style')).toContain('Noto Serif SC')
})

it('controls signature size independently from body size', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')
  fireEvent.change(screen.getByRole('slider', { name: '署名字号' }), {
    target: { value: '42' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '正文字号' }), {
    target: { value: '64' },
  })

  expect(screen.getByTestId('preview-signature')).toHaveStyle({ fontSize: '42px' })
})

it('controls signature color independently from body color', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')
  fireEvent.change(screen.getByLabelText('署名颜色'), {
    target: { value: '#B23A48' },
  })

  expect(screen.getByTestId('preview-signature')).toHaveStyle({ color: '#B23A48' })
  expect(screen.getByTestId('preview-body')).not.toHaveStyle({ color: '#B23A48' })
})

it('keeps a selected signature anchor when the body becomes multiline', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('署名文字'), '摄影 / 林野')
  await user.click(screen.getByRole('button', { name: '右上' }))
  await user.clear(screen.getByLabelText('正文内容'))
  await user.type(screen.getByLabelText('正文内容'), '第一行{enter}第二行{enter}第三行')

  expect(screen.getByTestId('preview-signature')).toHaveStyle({
    top: '6%',
    textAlign: 'right',
  })
})

it('uploads, keeps, and removes a cover background image', async () => {
  const user = userEvent.setup()
  render(<App />)
  const file = new File(['image'], 'poster.jpg', { type: 'image/jpeg' })

  expect(screen.queryByRole('slider', { name: '背景图左右位置' })).not.toBeInTheDocument()
  expect(screen.queryByRole('slider', { name: '背景图透明度' })).not.toBeInTheDocument()
  await user.upload(screen.getByLabelText('上传背景图'), file)
  expect(screen.getByTestId('preview-background-image')).toHaveAttribute('src', 'blob:poster')
  expect(screen.getByTestId('preview-background-image')).toHaveClass('preview-background-image')

  fireEvent.change(screen.getByRole('slider', { name: '背景图左右位置' }), {
    target: { value: '20' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '背景图上下位置' }), {
    target: { value: '75' },
  })
  expect(screen.getByTestId('preview-background-image')).toHaveStyle({
    objectPosition: '20% 75%',
  })

  fireEvent.change(screen.getByRole('slider', { name: '背景图透明度' }), {
    target: { value: '55' },
  })
  fireEvent.change(screen.getByRole('slider', { name: '背景图模糊度' }), {
    target: { value: '12' },
  })
  expect(screen.getByTestId('preview-background-image')).toHaveStyle({
    opacity: '0.55',
    filter: 'blur(12px)',
  })

  await user.click(screen.getByRole('button', { name: /方图 1:1/ }))
  expect(screen.getByTestId('preview-background-image')).toHaveAttribute('src', 'blob:poster')

  await user.click(screen.getByRole('button', { name: '移除背景图' }))
  expect(screen.queryByTestId('preview-background-image')).not.toBeInTheDocument()
  expect(screen.queryByRole('slider', { name: '背景图左右位置' })).not.toBeInTheDocument()
  expect(screen.queryByRole('slider', { name: '背景图透明度' })).not.toBeInTheDocument()
})
